const mongoose = require("mongoose");
const DistributionSchema = require("./Distribution");
const InvestmentSchema = require("./Investment");
const EventSeriesSchema = require("./EventSeries");
const InvestmentTypeSchema = require("./InvestmentType");

const ScenarioSchema = new mongoose.Schema({
  owner: { type: String },
  readAccess: [{ type: String }],
  writeAccess: [{ type: String }],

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

  investmentTypes: [InvestmentTypeSchema],
  investments: [InvestmentSchema],
  eventSeries: [EventSeriesSchema],

  spendingStrategy: [{ type: String }],
  withdrawalStrategy: [{ type: String }],

  inflationAssumption: { type: DistributionSchema },
  rmdStrategy: [{ type: String }],
  rothConversionOpt: { type: Boolean, default: false },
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
