const mongoose = require("mongoose");
const DistributionSchema = require("./Distribution");

const ScenarioSchema = new mongoose.Schema({
  // TODO: Users

  name: { type: String, required: true },
  maritalStatus: {
    type: String,
    enum: ["single", "married"],
    required: true,
  },

  birthYear: { type: Number, required: true },
  lifeExpectancy: { type: DistributionSchema },
  spouseBirthYear: { type: Number },
  spouseLifeExpectancy: { type: DistributionSchema },
  financialGoal: { type: Number, required: true },
  residenceState: { type: String, required: true },

  investmentTypes: [
    { type: mongoose.Schema.Types.ObjectId, ref: "InvestmentType" },
  ],
  investments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Investment" }],
  eventSeries: [{ type: mongoose.Schema.Types.ObjectId, ref: "EventSeries" }],

  spendingStrategy: {
    type: {
      type: String,
      enum: ["fixed", "percentage", "dynamic"],
      default: "fixed",
    },
    fixedAmount: { type: Number },
    percentage: { type: Number },
    floor: { type: Number },
    ceiling: { type: Number },
    discretionaryExpenses: [{ type: String }],
  },

  withdrawalStrategy: {
    type: {
      type: String,
      enum: ["proportional", "taxable-first", "tax-efficient"],
      default: "proportional",
    },
    investmentOrder: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Investment" },
    ],
  },

  inflationAssumption: { type: DistributionSchema },
  rmdEnabled: { type: Boolean, default: true },
  rmdStartAge: { type: Number, default: 73 },
  rmdStrategy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Investment" }],
  rothConversionOpt: { type: Boolean, default: false },
  rothMaxConversion: { type: Number },
  rothTaxBracket: { type: String },
  rothStartAge: { type: Number },
  rothEndAge: { type: Number },
  rothConversionStrategy: [
    { type: mongoose.Schema.Types.ObjectId, ref: "Investment" },
  ],

  afterTaxContributionLimit: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Update the time before saving after editing
ScenarioSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model("Scenario", ScenarioSchema);
