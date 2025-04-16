const fs = require("fs");
const yaml = require("js-yaml");
const Scenario = require("../models/Scenario");
const InvestmentType = require("../models/InvestmentType");
const Investment = require("../models/Investment");
const EventSeries = require("../models/EventSeries");
const models = {
  IncomeEventSeries: require("../models/IncomeEventSeries"),
  ExpenseEventSeries: require("../models/ExpenseEventSeries"),
  InvestEventSeries: require("../models/InvestEventSeries"),
  RebalanceEventSeries: require("../models/RebalanceEventSeries"),
};

// Helper: Find or create InvestmentType by name
async function findOrCreateInvestmentType(data) {
  let doc = await InvestmentType.findOne({ name: data.name });
  if (!doc) doc = await InvestmentType.create(data);
  return doc;
}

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
    const investmentTypesMap = {};
    for (const it of obj.investmentTypes) {
      const doc = await findOrCreateInvestmentType({
        name: it.name,
        description: it.description,
        expenseRatio: it.expenseRatio,
        expectedAnnualIncome: {
          value: it.incomeDistribution,
          metric: it.incomeAmtOrPct === "amount" ? "fixed" : it.incomeAmtOrPct,
        },
        expectedAnnualReturn: {
          value: it.returnDistribution,
          metric: it.returnAmtOrPct === "amount" ? "fixed" : it.returnAmtOrPct,
        },
        taxability: it.taxability,
      });
      investmentTypesMap[it.name] = doc;
    }

    // Investments: Create objects, not documents
    const embeddedInvestments = []; // Store the objects here
    const investmentIdMapForStrategies = {}; // Optional: If needed to quickly find investment data by ID later

    for (const inv of obj.investments) {
      const typeDoc = investmentTypesMap[inv.investmentType];
      if (!typeDoc) {
        console.warn(
          `Investment type "${inv.investmentType}" not found for investment ID "${inv.id}"`
        );
        continue;
      }
      const investmentObject = {
        id: inv.id, // Store the string ID from YAML
        investmentType: typeDoc._id, // Store the ObjectId reference to the type
        taxStatus: inv.taxStatus,
        value: inv.value, // Assuming 'value' in YAML maps to 'initialAmount'
        // Add other fields from InvestmentSchema as needed
      };
      embeddedInvestments.push(investmentObject);
      investmentIdMapForStrategies[inv.id] = investmentObject; // Store object if needed elsewhere
    }

    // EventSeries
    const eventSeriesMap = {};
    for (const esData of obj.eventSeries) {
      // 1. Map YAML type to Model Name
      let modelName;
      let specificData = {};
      switch (esData.type.toLowerCase()) {
        case "income":
          modelName = "IncomeEventSeries";
          specificData = {
            initialAmount: esData.initialAmount,
            // Map YAML fields to the 'expectedChange' object required by the model
            expectedChange: {
              value: esData.changeDistribution, // Map YAML 'changeDistribution' to 'expectedChange.value'
              type:
                esData.changeAmtOrPct === "amount"
                  ? "fixed"
                  : esData.changeAmtOrPct, // Map YAML 'changeAmtOrPct' to 'expectedChange.type'
            },
            inflationAdjusted: esData.inflationAdjusted,
            userPercent: esData.userFraction, // Map YAML 'userFraction' to 'userPercent'
            isSocialSecurity: esData.socialSecurity, // Map YAML 'socialSecurity' to 'isSocialSecurity'
          };
          break;
        case "expense":
          modelName = "ExpenseEventSeries";
          // Similar mapping might be needed here if ExpenseEventSeries model differs from YAML
          specificData = {
            initialAmount: esData.initialAmount,
            // Assuming ExpenseEventSeries model also uses 'expectedChange'
            expectedChange: {
              value: esData.changeDistribution,
              type:
                esData.changeAmtOrPct === "amount"
                  ? "fixed"
                  : esData.changeAmtOrPct,
            },
            inflationAdjusted: esData.inflationAdjusted,
            userPercent: esData.userFraction, // Assuming ExpenseEventSeries uses userPercent
            isDiscretionary: esData.discretionary,
          };
          break;
        case "invest":
          modelName = "InvestEventSeries";
          const isGlidePath = esData.glidePath === true; // Get boolean from YAML
          const allocation1_ids_strings = [];
          const allocation1_pcts = [];
          if (
            typeof esData.assetAllocation === "object" &&
            esData.assetAllocation !== null
          ) {
            for (const investmentId in esData.assetAllocation) {
              if (
                Object.hasOwnProperty.call(esData.assetAllocation, investmentId)
              ) {
                // Check if this ID exists in the investments we are embedding
                if (investmentIdMapForStrategies[investmentId]) {
                  allocation1_ids_strings.push(investmentId); // Store the STRING ID
                  allocation1_pcts.push(esData.assetAllocation[investmentId]);
                } else {
                  console.warn(
                    `Invest: Investment ID "${investmentId}" not found for event series "${esData.name}"`
                  );
                }
              }
            }
          }
          specificData = {
            isGlidePath: isGlidePath,
            strategy: allocation1_ids_strings, // Array of ObjectIds
            maximumCash: esData.maxCash,
          };
          if (isGlidePath) {
            // Process assetAllocation2 for glide path end percentages
            const allocation2_pcts = [];
            if (Array.isArray(esData.assetAllocation2)) {
              // Assuming assetAllocation2 has the same investments in the same order as assetAllocation1
              for (let i = 0; i < esData.assetAllocation2.length; i++) {
                const item2 = esData.assetAllocation2[i];
                const investmentId2 = Object.keys(item2)[0];
                // Optional: Add a check here to ensure investmentId2 matches the one at the same index in assetAllocation1 if needed
                allocation2_pcts.push(item2[investmentId2]);
              }
            }
            specificData.glidePathStart = allocation1_pcts; // Percentages from assetAllocation
            specificData.glidePathEnd = allocation2_pcts; // Percentages from assetAllocation2
          } else {
            specificData.fixedPercentages = allocation1_pcts; // Percentages from assetAllocation
          }
          break;
        case "rebalance":
          modelName = "RebalanceEventSeries";
          // Check for glidePath boolean in YAML, default to false if missing
          const isRebalanceGlidePath = esData.glidePath === true;

          // Process assetAllocation (same logic as 'invest')
          const rebalance_ids_strings = [];
          const rebalance_pcts1 = [];
          if (
            typeof esData.assetAllocation === "object" &&
            esData.assetAllocation !== null
          ) {
            for (const investmentId in esData.assetAllocation) {
              if (
                Object.hasOwnProperty.call(esData.assetAllocation, investmentId)
              ) {
                // Check if this ID exists in the investments we are embedding
                if (investmentIdMapForStrategies[investmentId]) {
                  rebalance_ids_strings.push(investmentId); // Store the STRING ID
                  rebalance_pcts1.push(esData.assetAllocation[investmentId]);
                } else {
                  console.warn(
                    `Rebalance: Investment ID "${investmentId}" not found for event series "${esData.name}"`
                  );
                }
              }
            }
          } else {
            console.warn(
              `Rebalance: assetAllocation missing or invalid for event series "${esData.name}"`
            );
          }
          // Prepare specificData based on whether it's a glide path
          specificData = {
            isGlidePath: isRebalanceGlidePath, // Set based on YAML or default false
            strategy: rebalance_ids_strings, // Array of ObjectIds
            // maximumCash is NOT part of RebalanceEventSeries
          };

          if (isRebalanceGlidePath) {
            // Process assetAllocation2 for glide path end percentages (same logic as 'invest')
            const rebalance_pcts2 = [];
            if (Array.isArray(esData.assetAllocation2)) {
              for (let i = 0; i < esData.assetAllocation2.length; i++) {
                const item2 = esData.assetAllocation2[i];
                const investmentId2 = Object.keys(item2)[0];
                // Assuming order matches assetAllocation1
                rebalance_pcts2.push(item2[investmentId2]);
              }
            } else {
              console.warn(
                `Rebalance: glidePath is true but assetAllocation2 is missing or invalid for event series "${esData.name}"`
              );
            }
            specificData.glidePathStart = rebalance_pcts1; // Percentages from assetAllocation
            specificData.glidePathEnd = rebalance_pcts2; // Percentages from assetAllocation2
          } else {
            specificData.fixedPercentages = rebalance_pcts1; // Percentages from assetAllocation
          }
          break;
        default:
          console.warn(`Unknown event series type: ${esData.type}`);
          continue; // Skip this event series
      }

      if (!modelName || !models[modelName]) {
        console.warn(`Model not found for event series type: ${modelName}`);
        continue;
      }

      // 2. Create the specific event document (e.g., IncomeEventSeries)
      // First, try to find if a specific event with the same core properties already exists
      // (This simple find might need refinement based on unique constraints)
      let specificDoc = await models[modelName].findOne(specificData);
      if (!specificDoc) {
        specificDoc = await models[modelName].create(specificData);
      }

      // 3. Find or Create the base EventSeries document, linking the specific one
      let baseDoc = await EventSeries.findOne({ name: esData.name });
      if (!baseDoc) {
        baseDoc = await EventSeries.create({
          name: esData.name,
          description: esData.description,
          start: esData.start,
          duration: esData.duration,
          type: modelName, // Use the correct Model Name for the enum
          specifications: specificDoc._id, // Link to the specific document
        });
      } else {
        // Optionally update if found?
        baseDoc.description = esData.description;
        baseDoc.start = esData.start;
        baseDoc.duration = esData.duration;
        baseDoc.type = modelName;
        baseDoc.specifications = specificDoc._id;
        await baseDoc.save();
      }

      eventSeriesMap[esData.name] = baseDoc;
    }

    // Strategies: Assign string arrays directly
    const spendingStrategy = (obj.spendingStrategy || [])
      .map((name) => eventSeriesMap[name]?._id) // This remains ObjectId ref to EventSeries
      .filter(Boolean);
    // Keep string IDs from YAML for these strategies
    const expenseWithdrawalStrategy = obj.expenseWithdrawalStrategy || [];
    const rmdStrategy = obj.RMDStrategy || [];
    const rothConversionStrategy = obj.RothConversionStrategy || [];

    // Build scenario
    const scenario = new Scenario({
      name: obj.name,
      maritalStatus,
      birthYear,
      spouseBirthYear,
      lifeExpectancy,
      spouseLifeExpectancy,
      financialGoal: obj.financialGoal,
      residenceState: obj.residenceState,
      investmentTypes: Object.values(investmentTypesMap).map((d) => d._id),
      investments: embeddedInvestments,
      eventSeries: Object.values(eventSeriesMap).map((d) => d._id), // Use the baseDoc._id
      spendingStrategy,
      expenseWithdrawalStrategy,
      rmdStrategy,
      rothConversionOpt: obj.RothConversionOpt,
      rothMaxConversion: obj.RothMaxConversion,
      rothTaxBracket: obj.RothTaxBracket,
      rothStartAge: obj.RothConversionStart
        ? obj.RothConversionStart - birthYear
        : undefined,
      rothEndAge: obj.RothConversionEnd
        ? obj.RothConversionEnd - birthYear
        : undefined,
      rothConversionStrategy,
      inflationAssumption: obj.inflationAssumption,
      afterTaxContributionLimit: obj.afterTaxContributionLimit,
    });

    await scenario.save();
    res.json({ message: "Scenario imported", scenarioId: scenario._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Export Scenario to YAML
exports.exportScenario = async (req, res) => {
  try {
    const scenario = await Scenario.findById(req.params.id)
      .populate("investmentTypes")
      .populate("investments")
      .populate("eventSeries")
      .populate("spendingStrategy")
      .populate("expenseWithdrawalStrategy")
      .populate("rmdStrategy")
      .populate("rothConversionStrategy");

    if (!scenario) return res.status(404).send("Not found");

    // Map back to YAML format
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
      investmentTypes: scenario.investmentTypes.map((it) => ({
        name: it.name,
        description: it.description,
        returnAmtOrPct: it.expectedAnnualReturn.type,
        returnDistribution: it.expectedAnnualReturn.value,
        expenseRatio: it.expenseRatio,
        incomeAmtOrPct: it.expectedAnnualIncome.type,
        incomeDistribution: it.expectedAnnualIncome.value,
        taxability: it.taxability,
      })),
      investments: scenario.investments.map((inv) => ({
        investmentType: inv.investmentType.name,
        value: inv.value,
        taxStatus: inv.taxStatus,
        id: inv._id.toString(),
      })),
      eventSeries: scenario.eventSeries.map((es) => ({
        name: es.name,
        description: es.description,
        start: es.start,
        duration: es.duration,
        type: es.type,
        ...es._doc,
      })),
      inflationAssumption: scenario.inflationAssumption,
      afterTaxContributionLimit: scenario.afterTaxContributionLimit,
      spendingStrategy: (scenario.spendingStrategy || []).map((es) => es.name),
      expenseWithdrawalStrategy: (scenario.expenseWithdrawalStrategy || []).map(
        (inv) => inv._id.toString()
      ),
      RMDStrategy: (scenario.rmdStrategy || []).map((inv) =>
        inv._id.toString()
      ),
      RothConversionOpt: scenario.rothConversionOpt,
      RothConversionStart: scenario.rothStartAge
        ? scenario.birthYear + scenario.rothStartAge
        : undefined,
      RothConversionEnd: scenario.rothEndAge
        ? scenario.birthYear + scenario.rothEndAge
        : undefined,
      RothConversionStrategy: (scenario.rothConversionStrategy || []).map(
        (inv) => inv._id.toString()
      ),
      financialGoal: scenario.financialGoal,
      residenceState: scenario.residenceState,
    };

    const yamlText = yaml.dump(yamlObj);
    res.setHeader("Content-Disposition", "attachment; filename=scenario.yaml");
    res.type("text/yaml").send(yamlText);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
