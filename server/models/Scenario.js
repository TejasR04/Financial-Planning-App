const mongoose = require("mongoose");
const DistributionSchema = require("./Distribution");
const InvestmentSchema = require("./Investment");
const EventSeriesSchema = require("./EventSeries");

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
  investments: [InvestmentSchema],
  eventSeries: [{ type: mongoose.Schema.Types.ObjectId, ref: "EventSeries" }],

  // TODO: Spending/Withdrawl strategies
  withdrawalStrategy: [{ type: String }],

  inflationAssumption: { type: DistributionSchema },
  rmdStrategy: [{ type: String }],
  rothConversionOpt: { type: Boolean, default: false },
  rothMaxConversion: { type: Number },
  rothTaxBracket: { type: String },
  rothStartAge: { type: Number },
  rothEndAge: { type: Number },
  rothConversionStrategy: [{ type: String }],

  afterTaxContributionLimit: { type: Number },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Update time to use later to prevent multiple people editing
ScenarioSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model("Scenario", ScenarioSchema);