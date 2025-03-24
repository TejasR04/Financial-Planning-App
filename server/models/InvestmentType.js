const mongoose = require('mongoose')
let Schema = mongoose.Schema;

const InvestmentTypeSchema = new mongoose.Schema({
    name: {type: String, required: true},
    description: {type: String, required: true}, 
    expenseRatio: {type: Number, required: true}, 
    expectedAnnualIncome: {type: Number, required: true}, 
    expectedAnnualReturn: {type: Number, required: true}, 
    taxability: {type: Boolean, required: true},
});

module.exports = mongoose.model("InvestmentType", InvestmentTypeSchema);