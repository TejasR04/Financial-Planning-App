const mongoose = require("mongoose");
const ExpenseEventSeries = require("../models/ExpenseEventSeries");

describe("ExpenseEventSeries Model Test", () => {
  beforeAll(async () => {
    // Connect to an in-memory MongoDB instance for testing
    const { MongoMemoryServer } = require("mongodb-memory-server");
    const mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  }, 10000);

  afterAll(async () => {
    // Disconnect from the database after all tests
    await mongoose.disconnect();
    await mongoose.connection.close();
  });

  it("should create and save an ExpenseEventSeries successfully", async () => {
    const validExpenseEventSeries = new ExpenseEventSeries({
      initialAmount: 5000,
      expectedChange: {
        value: { type: "fixed", value: 100 },
        type: "fixed",
      },
      inflationAdjusted: true,
      userPercent: 50,
      isDiscretionary: false,
    });

    const savedExpenseEventSeries = await validExpenseEventSeries.save();
    console.log("Saved ExpenseEventSeries:", savedExpenseEventSeries);

    // Assertions
    expect(savedExpenseEventSeries._id).toBeDefined();
    expect(savedExpenseEventSeries.initialAmount).toBe(5000);
    expect(savedExpenseEventSeries.expectedChange.value.type).toBe("fixed");
    expect(savedExpenseEventSeries.expectedChange.value.value).toBe(100);
    expect(savedExpenseEventSeries.expectedChange.type).toBe("fixed");
    expect(savedExpenseEventSeries.inflationAdjusted).toBe(true);
    expect(savedExpenseEventSeries.userPercent).toBe(50);
    expect(savedExpenseEventSeries.isDiscretionary).toBe(false);
  });

  it("should fail to create an ExpenseEventSeries without required fields", async () => {
    const invalidExpenseEventSeries = new ExpenseEventSeries({
      // Missing required fields like `initialAmount` and `expectedChange`
      inflationAdjusted: true,
      isDiscretionary: false,
    });

    let error;
    try {
      await invalidExpenseEventSeries.save();
    } catch (err) {
      error = err;
    }

    // Assertions
    expect(error).toBeDefined();
    expect(error.name).toBe("ValidationError");
    expect(error.errors.initialAmount).toBeDefined();
    expect(error.errors["expectedChange.value"]).toBeDefined();
  });
});
