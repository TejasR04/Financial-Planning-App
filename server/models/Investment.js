const mongoose = require('mongoose');

const InvestmentSchema = new mongoose.Schema({
  investmentType: { type: mongoose.Schema.Types.ObjectId, ref: 'InvestmentType', required: true },
  value: { type: Number, required: true },
  taxStatus: { type: String, required: true }
});

module.exports = mongoose.models.Investment || mongoose.model('Investment', InvestmentSchema);