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
  const investmentIdMapForStrategies = {}; 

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
              event: esData.start.eventSeries
                ? nameToId[esData.start.eventSeries]
                : null,
            }
          : esData.start.type === "startAfter"
          ? {
              type: "EventEnd",
              distribution: { type: "fixed", value: 0 },
              event: esData.start.eventSeries
                ? nameToId[esData.start.eventSeries]
                : null,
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
  return modelInvestmentTypes.map((it) => {
    const returnDistributionValue =
      it.expectedAnnualReturn.value &&
      typeof it.expectedAnnualReturn.value.toObject === "function"
        ? it.expectedAnnualReturn.value.toObject()
        : it.expectedAnnualReturn.value;
    const incomeDistributionValue =
      it.expectedAnnualIncome.value &&
      typeof it.expectedAnnualIncome.value.toObject === "function"
        ? it.expectedAnnualIncome.value.toObject()
        : it.expectedAnnualIncome.value;

    const returnMetric = it.expectedAnnualReturn.metric || "percent";
    const incomeMetric = it.expectedAnnualIncome.metric || "percent";
    let returnDist = { ...returnDistributionValue };
    let incomeDist = { ...incomeDistributionValue };
    if (returnMetric === "percent") {
      if (returnDist.type === "fixed") {
        returnDist.value = returnDist.value / 100;
      } else if (returnDist.type === "normal") {
        returnDist.mean = returnDist.mean / 100;
        returnDist.stdev = returnDist.stdev / 100;
      } else if (returnDist.type === "uniform") {
        returnDist.lower = returnDist.lower / 100;
        returnDist.upper = returnDist.upper / 100;
      }
    }
    if (incomeMetric === "percent") {
      if (incomeDist.type === "fixed") {
        incomeDist.value = incomeDist.value / 100;
      } else if (incomeDist.type === "normal") {
        incomeDist.mean = incomeDist.mean / 100;
        incomeDist.stdev = incomeDist.stdev / 100;
      } else if (incomeDist.type === "uniform") {
        incomeDist.lower = incomeDist.lower / 100;
        incomeDist.upper = incomeDist.upper / 100;
      }
    }
    return {
      name: it.name,
      description: it.description,
      returnAmtOrPct: returnMetric === "fixed" ? "amount" : "percent",
      returnDistribution: returnDist,
      expenseRatio: it.expenseRatio / 100,
      incomeAmtOrPct: incomeMetric === "fixed" ? "amount" : "percent",
      incomeDistribution: incomeDist,
      taxability: it.taxability,
    };
  });
}

// Helper: Map embedded investment objects back to YAML format
function mapEmbeddedInvestmentsToYaml(modelInvestments) {
  const investmentTypeMap = {}
  if (
    modelInvestments.length > 0 &&
    modelInvestments[0]._parent &&
    modelInvestments[0]._parent.investmentTypes
  ) {
    modelInvestments[0]._parent.investmentTypes.forEach((type) => {
      if (type._id) {
        investmentTypeMap[type._id.toString()] = type.name;
      }
    });
  }
  return modelInvestments.map((inv) => {
    let mappedTaxStatus = inv.taxStatus;
    if (inv.taxStatus === "Non Retirement") {
      mappedTaxStatus = "non-retirement";
    } else if (inv.taxStatus === "Pre Tax Retirement") {
      mappedTaxStatus = "pre-tax";
    } else if (inv.taxStatus === "After Tax Retirement") {
      mappedTaxStatus = "after-tax";
    }
    let typeName = "unknown";
     if (inv.investmentType) {
       if (typeof inv.investmentType === "object" && inv.investmentType.name) {
         typeName = inv.investmentType.name;
       }
       else if (
         typeof inv.investmentType === "object" &&
         inv.investmentType._doc &&
         inv.investmentType._doc.name
       ) {
         typeName = inv.investmentType._doc.name;
       }
       else if (
         typeof inv.investmentType === "object" &&
         inv.investmentType._id
       ) {
         const typeId = inv.investmentType._id.toString();
         if (investmentTypeMap[typeId]) {
           typeName = investmentTypeMap[typeId];
         }
       }
       else {
         const typeId = String(inv.investmentType);
         if (investmentTypeMap[typeId]) {
           typeName = investmentTypeMap[typeId];
         } else {
           typeName = typeId;
         }
       }
     }
    return {
      investmentType: typeName,
      value: inv.value,
      taxStatus: mappedTaxStatus,
      id: inv._id ? inv._id.toString() : inv.id,
    };
  });
}

// Helper: Map embedded event series objects back to YAML format
function mapEmbeddedEventSeriesToYaml(modelEventSeries) {
  const idToName = {};
  modelEventSeries.forEach((es) => {
    idToName[es._id.toString()] = es.name;
  });
  return modelEventSeries.map((es) => {
    let startObj;
    if (es.start) {
      if (es.start.type === "EventStart") {
        let eventId = es.start.event;
        if (typeof eventId === "string") {
          eventId = eventId;
        } else if (eventId && typeof eventId.toString === "function") {
          eventId = eventId.toString();
        }
        const referencedName =
          eventId && idToName[eventId] ? idToName[eventId] : null;
        startObj = {
          type: "startWith",
          eventSeries: referencedName,
        };
      } else if (es.start.type === "EventEnd") {
        let eventId = es.start.event;
        if (typeof eventId === "string") {
          eventId = eventId;
        } else if (eventId && typeof eventId.toString === "function") {
          eventId = eventId.toString();
        }
        const referencedName =
          eventId && idToName[eventId] ? idToName[eventId] : null;
        startObj = {
          type: "startAfter",
          eventSeries: referencedName,
        };
      } else if (es.start.type === "Distribution") {
         startObj =
           es.start.distribution &&
           typeof es.start.distribution.toObject === "function"
             ? es.start.distribution.toObject()
             : es.start.distribution;
      } else {
        startObj = null;
      }
    } else {
      startObj = null;
    }

    const result = {
      name: es.name,
      description: es.description || "",
      start: startObj,
      duration: es.duration,
    };

    if (es.type === "IncomeEventSeries") {
      result.type = "income";
    } else if (es.type === "ExpenseEventSeries") {
      result.type = "expense";
    } else if (es.type === "InvestEventSeries") {
      result.type = "invest";
    } else if (es.type === "RebalanceEventSeries") {
      result.type = "rebalance";
    }

    if (es.specifications) {
      if (es.type === "IncomeEventSeries" || es.type === "ExpenseEventSeries") {
        const changeType = es.specifications.expectedChange.type;
        const sourceChangeValue = es.specifications.expectedChange.value;
        let changeDistribution =
          sourceChangeValue && typeof sourceChangeValue.toObject === "function"
            ? sourceChangeValue.toObject()
            : sourceChangeValue
            ? { ...sourceChangeValue }
            : {};
        if (changeType === "percent") {
          if (changeDistribution.type === "fixed") {
            changeDistribution.value = changeDistribution.value / 100;
          } else if (changeDistribution.type === "normal") {
            changeDistribution.mean = changeDistribution.mean / 100;
            changeDistribution.stdev = changeDistribution.stdev / 100;
          } else if (changeDistribution.type === "uniform") {
            changeDistribution.lower = changeDistribution.lower / 100;
            changeDistribution.upper = changeDistribution.upper / 100;
          }
        }

        result.initialAmount = es.specifications.initialAmount;
        result.changeAmtOrPct = changeType === "fixed" ? "amount" : "percent";
        result.changeDistribution = changeDistribution;
        result.inflationAdjusted = es.specifications.inflationAdjusted;
        result.userFraction = es.specifications.userPercent ? es.specifications.userPercent / 100 : 1.0;
        
        if (es.type === "IncomeEventSeries") {
          result.socialSecurity = es.specifications.isSocialSecurity;
        } else {
          result.discretionary = es.specifications.isDiscretionary;
        }
      } else if (es.type === "InvestEventSeries") {
        result.maxCash = es.specifications.maximumCash;
        const assetAllocation = {};
        const assetAllocation2 = {};
        
        if (es.specifications.strategy && es.specifications.strategy.length > 0) {
          if (!es.specifications.isGlidePath && es.specifications.fixedPercentages) {
            es.specifications.strategy.forEach((asset, index) => {
              if (index < es.specifications.fixedPercentages.length) {
                assetAllocation[asset] = es.specifications.fixedPercentages[index] / 100;
              }
            });
          } else if (es.specifications.isGlidePath) {
            es.specifications.strategy.forEach((asset, index) => {
              if (index < es.specifications.glidePathStart.length) {
                assetAllocation[asset] = es.specifications.glidePathStart[index] / 100;
              }
              if (index < es.specifications.glidePathEnd.length) {
                assetAllocation2[asset] = es.specifications.glidePathEnd[index] / 100;
              }
            });
          }
        }
        result.assetAllocation = assetAllocation;
        if (es.specifications.isGlidePath) {
          result.assetAllocation2 = assetAllocation2;
          result.glidePath = true;
        }
      } else if (es.type === "RebalanceEventSeries") {
        const assetAllocation = {};
        if (es.specifications.strategy && es.specifications.strategy.length > 0) {
          es.specifications.strategy.forEach((asset, index) => {
            if (index < es.specifications.fixedPercentages.length) {
              assetAllocation[asset] = es.specifications.fixedPercentages[index] / 100;
            }
          });
        }
        result.assetAllocation = assetAllocation;
      }
    }
    return result;
  });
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
    const scenario = await Scenario.findById(req.params.id);
    if (!scenario) return res.status(404).send("Not found");
    const investmentTypesMap = {};
    scenario.investmentTypes.forEach((type) => {
      investmentTypesMap[type._id.toString()] = type;
    });
    const processedInvestments = scenario.investments.map((inv) => {
      const typeId = inv.investmentType.toString();
      const type = investmentTypesMap[typeId];
      return {
        ...(inv.toObject ? inv.toObject() : inv),
        investmentType: type ? type : { name: "unknown" },
      };
    });

    if (!scenario) return res.status(404).send("Not found");
    let inflationAssumption = null;
    if (scenario.inflationAssumption) {
      inflationAssumption = scenario.inflationAssumption.toObject
        ? scenario.inflationAssumption.toObject()
        : { ...scenario.inflationAssumption };
      if (inflationAssumption.type === "fixed") {
        inflationAssumption.value = inflationAssumption.value / 100;
      } else if (inflationAssumption.type === "normal") {
        inflationAssumption.mean = inflationAssumption.mean / 100;
        inflationAssumption.stdev = inflationAssumption.stdev / 100;
      } else if (inflationAssumption.type === "uniform") {
        inflationAssumption.lower = inflationAssumption.lower / 100;
        inflationAssumption.upper = inflationAssumption.upper / 100;
      }
    }
    const lifeExpectancy = scenario.lifeExpectancy
      ? scenario.lifeExpectancy.toObject
        ? scenario.lifeExpectancy.toObject()
        : { ...scenario.lifeExpectancy }
      : null;

    const spouseLifeExpectancy = scenario.spouseLifeExpectancy
      ? scenario.spouseLifeExpectancy.toObject
        ? scenario.spouseLifeExpectancy.toObject()
        : { ...scenario.spouseLifeExpectancy }
      : null;

    // Map back to YAML format using helpers
    const yamlObj = {
      name: scenario.name,
      maritalStatus:
        scenario.maritalStatus === "married" ? "couple" : "individual",
      birthYears: scenario.spouseBirthYear
        ? [scenario.birthYear, scenario.spouseBirthYear]
        : [scenario.birthYear],
      lifeExpectancy: scenario.spouseLifeExpectancy
        ? [lifeExpectancy, spouseLifeExpectancy]
        : [lifeExpectancy],
      investmentTypes: mapModelInvestmentTypesToYaml(scenario.investmentTypes),
      investments: mapEmbeddedInvestmentsToYaml(processedInvestments),
      // Note: The event series mapping needs careful implementation based on schema
      eventSeries: mapEmbeddedEventSeriesToYaml(scenario.eventSeries),
      inflationAssumption: inflationAssumption,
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
