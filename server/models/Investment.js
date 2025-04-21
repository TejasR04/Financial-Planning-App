const mongoose = require("mongoose");

const InvestmentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: false },
  investmentType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "InvestmentType",
    required: true,
  },
  value: { type: Number, required: true },
  taxStatus: { type: String, required: true },
});

module.exports = InvestmentSchema;
