const fs = require("fs");
const yaml = require("js-yaml");
const Scenario = require("../models/Scenario");
const Investment = require("../models/Investment");
const mongoose = require("mongoose");
const InvestmentTypeSchema = require("../models/InvestmentType");
const InvestmentType = mongoose.model("InvestmentType", InvestmentTypeSchema);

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

    // Embed event series directly as subdocuments
    const embeddedEventSeries = obj.eventSeries.map((esData) => {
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
          specs = {
            initialAmount: esData.initialAmount,
            expectedChange: {
              type:
                esData.changeAmtOrPct === "amount"
                  ? "fixed"
                  : esData.changeAmtOrPct,
              value: esData.changeDistribution,
            },
            inflationAdjusted: esData.inflationAdjusted,
            userPercent: esData.userFraction,
            isSocialSecurity: esData.socialSecurity,
          };
          break;
        case "expense":
          specs = {
            initialAmount: esData.initialAmount,
            expectedChange: {
              type:
                esData.changeAmtOrPct === "amount"
                  ? "fixed"
                  : esData.changeAmtOrPct,
              value: esData.changeDistribution,
            },
            inflationAdjusted: esData.inflationAdjusted,
            userPercent: esData.userFraction,
            isDiscretionary: esData.discretionary,
          };
          break;
        case "invest":
          // map invest specifics (omitted for brevity, similar pattern)
          specs = {
            /* ... */
          };
          break;
        case "rebalance":
          specs = {
            /* ... */
          };
          break;
        default:
          specs = {};
      }
      return {
        name: esData.name,
        description: esData.description || "",
        start: {
          type: "Distribution",
          distribution: esData.start,
          event: null,
        },
        duration: {
          type: "Distribution",
          distribution: esData.duration,
          event: null,
        },
        type: typeMap[esData.type.toLowerCase()] || esData.type,
        specifications: specs,
      };
    });

    // Strategies: Assign string arrays directly
    const spendingStrategy = obj.spendingStrategy || [];
    // Keep string IDs from YAML for these strategies
    const withdrawalStrategy = obj.expenseWithdrawalStrategy || [];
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
      investmentTypes: Object.values(investmentTypesMap).map((d) =>
        d.toObject()
      ),
      investments: embeddedInvestments,
      eventSeries: embeddedEventSeries,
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
