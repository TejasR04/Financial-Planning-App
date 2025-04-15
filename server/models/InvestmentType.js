const mongoose = require('mongoose')
const DistributionSchema = require("./Distribution");
let Schema = mongoose.Schema;

const InvestmentTypeSchema = new mongoose.Schema({
    name: {type: String, required: true},
    description: {type: String, required: true}, 
    expenseRatio: {type: Number, required: true}, 
<<<<<<< Updated upstream
    expectedAnnualIncome: {type: DistributionSchema, required: true}, 
    expectedAnnualReturn: {type: DistributionSchema, required: true}, 
=======
    expectedAnnualIncome: {
        value: {type: DistributionSchema, required: true},
        metric: {type: String, enum: ["fixed", "percent"], required: true}
    },  
    expectedAnnualReturn: {
        value: {type: DistributionSchema, required: true},
        metric: {type: String, enum: ["fixed", "percent"], required: true}
    }, 
>>>>>>> Stashed changes
    taxability: {type: Boolean, required: true},
});

delete mongoose.connection.models["InvestmentType"];
module.exports = mongoose.model("InvestmentType", InvestmentTypeSchema);