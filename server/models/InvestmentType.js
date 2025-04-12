const mongoose = require('mongoose')
const DistributionSchema = require("./Distribution");
let Schema = mongoose.Schema;

const InvestmentTypeSchema = new mongoose.Schema({
    name: {type: String, required: true},
    description: {type: String, required: true}, 
    expenseRatio: {type: Number, required: true}, 
    expectedAnnualIncome: {type: DistributionSchema, required: true}, 
    expectedAnnualReturn: {type: DistributionSchema, required: true}, 
    taxability: {type: Boolean, required: true},
});

module.exports = mongoose.model("InvestmentType", InvestmentTypeSchema);