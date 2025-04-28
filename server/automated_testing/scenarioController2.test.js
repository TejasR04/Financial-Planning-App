const mongoose = require("mongoose");
const Scenario = require("../models/Scenario");
const Investment = require("../models/Investment");
const InvestmentType = require("../models/InvestmentType");

describe("Scenario Model Test with Investments", () => {
  beforeAll(async () => {
    // Connect to an in-memory MongoDB instance for testing
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  afterAll(async () => {
    // Disconnect from the database after all tests
    await mongoose.disconnect();
    await mongoose.connection.close();
  });

  it("should create and save a Scenario with investments successfully", async () => {
    // Create an InvestmentType document
    const investmentType = new InvestmentType({
      name: "Stock Fund",
      description: "A diversified stock fund",
      expenseRatio: 0.05,
      expectedAnnualIncome: {
        value: { type: "fixed", fixedValue: 200 },
        metric: "fixed",
      },
      expectedAnnualReturn: {
        value: { type: "fixed", fixedValue: 0.07 },
        metric: "percent",
      },
      taxability: true,
    });

    const savedInvestmentType = await investmentType.save();

    // Create Investment documents
    const investment1 = new Investment({
      investmentType: savedInvestmentType._id,
      value: 50000,
      taxStatus: "Taxable",
    });

    const investment2 = new Investment({
      investmentType: savedInvestmentType._id,
      value: 30000,
      taxStatus: "Tax-Deferred",
    });

    const savedInvestment1 = await investment1.save();
    const savedInvestment2 = await investment2.save();

    // Create a Scenario document with investments
    const scenario = new Scenario({
      name: "Retirement Plan with Investments",
      maritalStatus: "single",
      birthYear: 1980,
      lifeExpectancy: { type: "fixed", value: 85 },
      financialGoal: 2000000,
      residenceState: "NY",
      investments: [savedInvestment1._id, savedInvestment2._id],
    });

    const savedScenario = await scenario.save();

    // Log the saved Scenario
    console.log("Saved Scenario with Investments:", savedScenario);

    // Assertions
    expect(savedScenario._id).toBeDefined();
    expect(savedScenario.name).toBe("Retirement Plan with Investments");
    expect(savedScenario.maritalStatus).toBe("single");
    expect(savedScenario.birthYear).toBe(1980);
    expect(savedScenario.lifeExpectancy.type).toBe("fixed");
    expect(savedScenario.lifeExpectancy.value).toBe(85);
    expect(savedScenario.financialGoal).toBe(2000000);
    expect(savedScenario.residenceState).toBe("NY");
    expect(savedScenario.investments.length).toBe(2);
    expect(savedScenario.investments[0].toString()).toBe(
      savedInvestment1._id.toString()
    );
    expect(savedScenario.investments[1].toString()).toBe(
      savedInvestment2._id.toString()
    );
  });
});
