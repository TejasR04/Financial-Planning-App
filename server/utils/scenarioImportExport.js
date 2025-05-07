const fs = require("fs");
const yaml = require("js-yaml");
const Scenario = require("../models/Scenario");
const Investment = require("../models/Investment");
const mongoose = require("mongoose");
const InvestmentTypeSchema = require("../models/InvestmentType");
const InvestmentType = mongoose.model("InvestmentType", InvestmentTypeSchema);

// --- Helper Functions ---

// Helper: Find or create InvestmentType by name
async function findOrCreateInvestmentType(data) {
  let doc = await InvestmentType.findOne({ name: data.name });
  if (!doc) {
    doc = await InvestmentType.create(data);
  } else {
    doc.description = data.description;
    doc.expenseRatio = data.expenseRatio;
    doc.expectedAnnualIncome = data.expectedAnnualIncome;
    doc.expectedAnnualReturn = data.expectedAnnualReturn;
    doc.taxability = data.taxability;
    await doc.save();
  }
  return doc;
}

// Helper: Map YAML investment types to Mongoose InvestmentType documents
async function mapYamlInvestmentTypesToModel(yamlInvestmentTypes) {
  const investmentTypesMap = {};
  for (const it of yamlInvestmentTypes) {
    const incomeMetric = it.incomeAmtOrPct === "amount" ? "fixed" : it.incomeAmtOrPct;
    let incomeDistribution = { ...it.incomeDistribution };
    const returnMetric = it.returnAmtOrPct === "amount" ? "fixed" : it.returnAmtOrPct;
    let returnDistribution = { ...it.returnDistribution };
    if (incomeMetric === "percent") {
      if (incomeDistribution.type === "fixed") {
        incomeDistribution.value = incomeDistribution.value * 100;
      } else if (incomeDistribution.type === "normal") {
        incomeDistribution.mean = incomeDistribution.mean * 100;
        incomeDistribution.stdev = incomeDistribution.stdev * 100;
      } else if (incomeDistribution.type === "uniform") {
        incomeDistribution.lower = incomeDistribution.lower * 100;
        incomeDistribution.upper = incomeDistribution.upper * 100;
      }
    }
    if (returnMetric === "percent") {
      if (returnDistribution.type === "fixed") {
        returnDistribution.value = returnDistribution.value * 100;
      } else if (returnDistribution.type === "normal") {
        returnDistribution.mean = returnDistribution.mean * 100;
        returnDistribution.stdev = returnDistribution.stdev * 100;
      } else if (returnDistribution.type === "uniform") {
        returnDistribution.lower = returnDistribution.lower * 100;
        returnDistribution.upper = returnDistribution.upper * 100;
      }
    }
    const doc = await findOrCreateInvestmentType({
      name: it.name,
      description: it.description,
      expenseRatio: it.expenseRatio * 100,
      expectedAnnualIncome: {
        value: incomeDistribution,
        metric: incomeMetric,
      },
      expectedAnnualReturn: {
        value: returnDistribution,
        metric: returnMetric,
      },
      taxability: it.taxability,
    });
    investmentTypesMap[it.name] = doc;
  }
  return investmentTypesMap;
}

// Helper: Map YAML investments to embedded investment objects
function mapYamlInvestmentsToEmbedded(yamlInvestments, investmentTypesMap) {
  const embeddedInvestments = [];
  const investmentIdMapForStrategies = {}; // Optional: If needed

  for (const inv of yamlInvestments) {
    const typeDoc = investmentTypesMap[inv.investmentType];
    if (!typeDoc) {
      console.warn(
        `Investment type "${inv.investmentType}" not found for investment ID "${inv.id}"`
      );
      continue;
    }
    let mappedTaxStatus = inv.taxStatus;
    if (inv.taxStatus === "non-retirement") {
      mappedTaxStatus = "Non Retirement";
    } else if (inv.taxStatus === "pre-tax") {
      mappedTaxStatus = "Pre Tax Retirement";
    } else if (inv.taxStatus === "after-tax") {
      mappedTaxStatus = "After Tax Retirement";
    }
    const investmentObject = {
      id: inv.id, // Store the string ID from YAML
      investmentType: typeDoc._id, // Store the ObjectId reference to the type
      taxStatus: mappedTaxStatus,
      value: inv.value, // Assuming 'value' in YAML maps to 'initialAmount'
      // Add other fields from InvestmentSchema as needed
    };
    embeddedInvestments.push(investmentObject);
    investmentIdMapForStrategies[inv.id] = investmentObject; // Store object if needed elsewhere
  }
  return { embeddedInvestments, investmentIdMapForStrategies };
}

// Helper: Map YAML event series to embedded event series objects
function mapYamlEventSeriesToEmbedded(yamlEventSeries) {
  const nameToId = {};
  yamlEventSeries.forEach((es) => {
    nameToId[es.name] = new mongoose.Types.ObjectId();
  });
  return yamlEventSeries.map((esData) => {
    // Map YAML type to model name
    const typeMap = {
      income: "IncomeEventSeries",
      expense: "ExpenseEventSeries",
      invest: "InvestEventSeries",
      rebalance: "RebalanceEventSeries",
    };
    // Convert specifications
    let specs = {};
    switch (esData.type.toLowerCase()) {
      case "income":
      case "expense":
        let changeDistribution = { ...esData.changeDistribution };
        const changeType = esData.changeAmtOrPct === "amount" ? "fixed" : esData.changeAmtOrPct;
        if (changeType === "percent") {
          if (changeDistribution.type === "fixed") {
            changeDistribution.value = changeDistribution.value * 100;
          } else if (changeDistribution.type === "normal") {
            changeDistribution.mean = changeDistribution.mean * 100;
            changeDistribution.stdev = changeDistribution.stdev * 100;
          } else if (changeDistribution.type === "uniform") {
            changeDistribution.lower = changeDistribution.lower * 100;
            changeDistribution.upper = changeDistribution.upper * 100;
          }
        }
        specs = {
          initialAmount: esData.initialAmount,
          expectedChange: {
            type: changeType,
            value: changeDistribution,
          },
          inflationAdjusted: esData.inflationAdjusted,
          userPercent: esData.userFraction * 100,
          ...(esData.type.toLowerCase() === "income" 
            ? { isSocialSecurity: esData.socialSecurity } 
            : { isDiscretionary: esData.discretionary }),
        };
        break;
      case "invest":
        const investStrategy = [];
        const fixedPercentages = [];
        const glidePathStart = [];
        const glidePathEnd = [];
        if (esData.assetAllocation) {
          Object.entries(esData.assetAllocation).forEach(([key, value]) => {
            investStrategy.push(key);
            if (!esData.glidePath) {
              fixedPercentages.push(value * 100);
            } else {
              glidePathStart.push(value * 100);
            }
          });
        }
        if (esData.glidePath && esData.assetAllocation2) {
          investStrategy.forEach((key) => {
            const value = esData.assetAllocation2[key] || 0;
            glidePathEnd.push(value * 100);
          });
        }
        specs = {
          isGlidePath: esData.glidePath,
          strategy: investStrategy,
          fixedPercentages: !esData.glidePath ? fixedPercentages : [],
          glidePathStart: esData.glidePath ? glidePathStart : [],
          glidePathEnd: esData.glidePath ? glidePathEnd : [],
          maximumCash: esData.maxCash || 0,
        };
        break;
      case "rebalance":
        const rebalanceStrategy = [];
        const rebalancePercentages = [];
        if (esData.assetAllocation) {
          Object.entries(esData.assetAllocation).forEach(([key, value]) => {
            rebalanceStrategy.push(key);
            rebalancePercentages.push(value * 100);
          });
        }
        specs = {
          strategy: rebalanceStrategy,
          fixedPercentages: rebalancePercentages,
        };
        break;
      default:
        specs = {};
    }
    return {
      _id: nameToId[esData.name],
      name: esData.name,
      description: esData.description || "",
      start:
        esData.start.type === "startWith"
          ? {
              type: "EventStart",
              distribution: { type: "fixed", value: 0 },
              event: nameToId[esData.start.eventSeries],
            }
          : esData.start.type === "startAfter"
          ? {
              type: "EventEnd",
              distribution: { type: "fixed", value: 0 },
              event: nameToId[esData.start.eventSeries],
            }
          : { type: "Distribution", distribution: esData.start, event: null },
      duration: esData.duration,
      type: typeMap[esData.type.toLowerCase()] || esData.type,
      specifications: specs,
    };
  });
}

function newFunction(esData) {
  let changeDistribution = { ...esData.changeDistribution };
  const changeType = esData.changeAmtOrPct === "amount" ? "fixed" : esData.changeAmtOrPct;

  // If change type is percent, convert the distribution values
  if (changeType === "percent") {
    if (changeDistribution.type === "fixed") {
      changeDistribution.value = changeDistribution.value * 100;
    } else if (changeDistribution.type === "normal") {
      changeDistribution.mean = changeDistribution.mean * 100;
      changeDistribution.stdev = changeDistribution.stdev * 100;
    } else if (changeDistribution.type === "uniform") {
      changeDistribution.lower = changeDistribution.lower * 100;
      changeDistribution.upper = changeDistribution.upper * 100;
    }
  }
}

// Helper: Map Mongoose InvestmentType documents back to YAML format
function mapModelInvestmentTypesToYaml(modelInvestmentTypes) {
  return modelInvestmentTypes.map((it) => ({
    name: it.name,
    description: it.description,
    returnAmtOrPct: it.expectedAnnualReturn.type,
    returnDistribution: it.expectedAnnualReturn.value,
    expenseRatio: it.expenseRatio,
    incomeAmtOrPct: it.expectedAnnualIncome.type,
    incomeDistribution: it.expectedAnnualIncome.value,
    taxability: it.taxability,
  }));
}

// Helper: Map embedded investment objects back to YAML format
function mapEmbeddedInvestmentsToYaml(modelInvestments) {
  let mappedTaxStatus = inv.taxStatus;
  if (inv.taxStatus === "Non Retirement") {
    mappedTaxStatus = "non-retirement";
  } else if (inv.taxStatus === "Pre Tax Retirement") {
    mappedTaxStatus = "pre-tax";
  } else if (inv.taxStatus === "After Tax Retirement") {
    mappedTaxStatus = "after-tax";
  }
  return modelInvestments.map((inv) => ({
    investmentType: inv.investmentType.name, // Assumes investmentType is populated or has name
    value: inv.value,
    taxStatus: mappedTaxStatus,
    id: inv._id ? inv._id.toString() : inv.id, // Use _id if available (from DB), else use stored id
  }));
}

// Helper: Map embedded event series objects back to YAML format
function mapEmbeddedEventSeriesToYaml(modelEventSeries) {
  return modelEventSeries.map((es) => ({
    name: es.name,
    description: es.description,
    start: es.start, // Assuming start/duration structure matches YAML needs
    duration: es.duration,
    type: es.type, // May need reverse mapping from Model Name to YAML type string
    // Spread specifications; requires careful handling based on type
    // This part needs refinement based on how specifications are stored and need to be represented in YAML
    ...(es.specifications || {}), // Simplified; needs specific mapping per type
    // Reverse mapping for boolean/enum fields if necessary
    // e.g., changeAmtOrPct: es.specifications?.expectedChange?.type === 'fixed' ? 'amount' : es.specifications?.expectedChange?.type,
    // e.g., socialSecurity: es.specifications?.isSocialSecurity,
    // ... other fields based on type ...
    // The spread operator (...) might not correctly map back all fields as needed by the YAML structure.
    // A more robust approach would involve a switch statement similar to the import mapping.
    // For now, using _doc to get raw data, but this might include unwanted fields.
    ...es._doc.specifications, // Using _doc as a placeholder - needs proper mapping
  }));
}

// --- Main Functions ---

// Import Scenario from YAML
exports.importScenario = async (req, res) => {
  try {
    const yamlText = req.file.buffer.toString();
    const obj = yaml.load(yamlText);

    // Map maritalStatus
    const maritalStatus = obj.maritalStatus === "couple" ? "married" : "single";

    // User/Spouse
    const birthYear = obj.birthYears[0];
    const spouseBirthYear = obj.birthYears[1];
    const lifeExpectancy = obj.lifeExpectancy[0];
    const spouseLifeExpectancy = obj.lifeExpectancy[1];

    // InvestmentTypes
    const investmentTypesMap = await mapYamlInvestmentTypesToModel(
      obj.investmentTypes
    );

    // Investments
    const { embeddedInvestments } = mapYamlInvestmentsToEmbedded(
      obj.investments,
      investmentTypesMap
    );

    // Event Series
    const embeddedEventSeries = mapYamlEventSeriesToEmbedded(obj.eventSeries);

    // Strategies: Assign string arrays directly
    const spendingStrategy = obj.spendingStrategy || [];
    // Keep string IDs from YAML for these strategies
    const withdrawalStrategy = obj.expenseWithdrawalStrategy || [];
    const rmdStrategy = obj.RMDStrategy || [];
    const rothConversionStrategy = obj.RothConversionStrategy || [];

    let inflationAssumption = null;
    if (obj.inflationAssumption) {
      inflationAssumption = { ...obj.inflationAssumption };
      if (inflationAssumption.type === "fixed") {
        inflationAssumption.value = inflationAssumption.value * 100;
      } else if (inflationAssumption.type === "normal") {
        inflationAssumption.mean = inflationAssumption.mean * 100;
        inflationAssumption.stdev = inflationAssumption.stdev * 100;
      } else if (inflationAssumption.type === "uniform") {
        inflationAssumption.lower = inflationAssumption.lower * 100;
        inflationAssumption.upper = inflationAssumption.upper * 100;
      }
    }
    // Build scenario
    const scenario = new Scenario({
      owner: req.body.userEmail.trim().toLowerCase(),
      readAccess: [],
      writeAccess: [],
      name: obj.name,
      maritalStatus,
      birthYear,
      spouseBirthYear,
      lifeExpectancy,
      spouseLifeExpectancy,
      financialGoal: obj.financialGoal,
      residenceState: obj.residenceState,
      investmentTypes: Object.values(investmentTypesMap).map(
        (d) => d.toObject() // Store as plain objects if needed, or just IDs
      ),
      investments: embeddedInvestments, // Use the mapped embedded investments
      eventSeries: embeddedEventSeries, // Use the mapped embedded event series
      spendingStrategy,
      withdrawalStrategy,
      rmdStrategy,
      rothConversionOpt: obj.RothConversionOpt,
      rothStartAge: obj.RothConversionStart
        ? obj.RothConversionStart - birthYear
        : undefined,
      rothEndAge: obj.RothConversionEnd
        ? obj.RothConversionEnd - birthYear
        : undefined,
      rothConversionStrategy,
      inflationAssumption: inflationAssumption,
      afterTaxContributionLimit: obj.afterTaxContributionLimit,
    });

    await scenario.save();
    res.json({ message: "Scenario imported", scenarioId: scenario._id });
  } catch (err) {
    console.error("Import Error:", err); // Log detailed error
    res.status(500).json({ error: err.message });
  }
};

// Export Scenario to YAML
exports.exportScenario = async (req, res) => {
  try {
    const scenario = await Scenario.findById(req.params.id)
      // Ensure necessary fields within embedded documents are populated if needed
      // Adjust populate calls based on actual schema structure and needs
      .populate("investmentTypes") // Assuming investmentTypes are stored as references
      // If investments/eventSeries are truly embedded, populate might not be needed/work as expected
      // If they contain references (like investmentType within investments), populate those
      .populate({
        path: "investments",
        populate: { path: "investmentType" }, // Populate the referenced InvestmentType within each investment
      })
      // Populate strategy arrays if they contain references (ObjectIds)
      // .populate('spendingStrategy') // Assuming these store ObjectIds or names that need mapping
      // .populate('expenseWithdrawalStrategy')
      // .populate('rmdStrategy')
      // .populate('rothConversionStrategy')
      .lean(); // Use .lean() for plain JS objects, potentially faster

    if (!scenario) return res.status(404).send("Not found");

    // Map back to YAML format using helpers
    const yamlObj = {
      name: scenario.name,
      maritalStatus:
        scenario.maritalStatus === "married" ? "couple" : "individual",
      birthYears: scenario.spouseBirthYear
        ? [scenario.birthYear, scenario.spouseBirthYear]
        : [scenario.birthYear],
      lifeExpectancy: scenario.spouseLifeExpectancy
        ? [scenario.lifeExpectancy, scenario.spouseLifeExpectancy]
        : [scenario.lifeExpectancy],
      investmentTypes: mapModelInvestmentTypesToYaml(scenario.investmentTypes),
      investments: mapEmbeddedInvestmentsToYaml(scenario.investments),
      // Note: The event series mapping needs careful implementation based on schema
      eventSeries: mapEmbeddedEventSeriesToYaml(scenario.eventSeries),
      inflationAssumption: scenario.inflationAssumption,
      afterTaxContributionLimit: scenario.afterTaxContributionLimit,
      // Map strategy arrays back to IDs or names as required by YAML
      // This assumes strategies store references that need mapping back to IDs/names
      spendingStrategy: (scenario.spendingStrategy || []).map((ref) =>
        ref.toString()
      ), // Example if storing ObjectIds
      expenseWithdrawalStrategy: (scenario.withdrawalStrategy || []).map(
        (ref) => ref.toString()
      ), // Use correct field name
      RMDStrategy: (scenario.rmdStrategy || []).map((ref) => ref.toString()),
      RothConversionOpt: scenario.rothConversionOpt,
      RothConversionStart: scenario.rothStartAge
        ? scenario.birthYear + scenario.rothStartAge
        : undefined,
      RothConversionEnd: scenario.rothEndAge
        ? scenario.birthYear + scenario.rothEndAge
        : undefined,
      RothConversionStrategy: (scenario.rothConversionStrategy || []).map(
        (ref) => ref.toString()
      ),
      financialGoal: scenario.financialGoal,
      residenceState: scenario.residenceState,
    };

    const yamlText = yaml.dump(yamlObj);
    res.setHeader("Content-Disposition", "attachment; filename=scenario.yaml");
    res.type("text/yaml").send(yamlText);
  } catch (err) {
    console.error("Export Error:", err); // Log detailed error
    res.status(500).json({ error: err.message });
  }
};
