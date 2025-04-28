const mongoose = require("mongoose");
const Scenario = require("../models/Scenario");

describe("Scenario Model Test", () => {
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

  it("should create and save a Scenario successfully with only required fields", async () => {
    const validScenario = new Scenario({
      name: "Retirement Plan",
      maritalStatus: "single",
      birthYear: 1985,
      lifeExpectancy: { type: "fixed", value: 85 },
      financialGoal: 1000000,
      residenceState: "NY",
    });

    const savedScenario = await validScenario.save();

    console.log("Saved Scenario:", savedScenario);

    // Assertions
    expect(savedScenario._id).toBeDefined();
    expect(savedScenario.name).toBe("Retirement Plan");
    expect(savedScenario.maritalStatus).toBe("single");
    expect(savedScenario.birthYear).toBe(1985);
    expect(savedScenario.lifeExpectancy.type).toBe("fixed");
    expect(savedScenario.lifeExpectancy.value).toBe(85);
    expect(savedScenario.financialGoal).toBe(1000000);
    expect(savedScenario.residenceState).toBe("NY");
    expect(savedScenario.createdAt).toBeDefined();
    expect(savedScenario.updatedAt).toBeDefined();
  });

  it("should fail to create a Scenario without required fields", async () => {
    const invalidScenario = new Scenario({
      // Missing required fields like `name`, `maritalStatus`, etc.
    });

    let error;
    try {
      await invalidScenario.save();
    } catch (err) {
      error = err;
    }

    // Assertions
    expect(error).toBeDefined();
    expect(error.name).toBe("ValidationError");
    expect(error.errors.name).toBeDefined();
    expect(error.errors.maritalStatus).toBeDefined();
    expect(error.errors.birthYear).toBeDefined();
    expect(error.errors.financialGoal).toBeDefined();
    expect(error.errors.residenceState).toBeDefined();
  });
});
