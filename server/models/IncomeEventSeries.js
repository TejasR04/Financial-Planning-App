const mongoose = require('mongoose')
const DistributionSchema = require("./Distribution");

const IncomeEventSeriesSchema = new mongoose.Schema({
    initialAmount: {type: Number, required: true},
    expectedChange: {
        value: {type: DistributionSchema, required: true},
        type: {type: String, enum: ["fixed", "percent"], required: true}
    }, 
    inflationAdjusted: {type: Boolean, required: true}, 
    userPercent: {type: Number, required: false},
    isSocialSecurity: {type: Boolean, required: true}
});

module.exports = mongoose.model("IncomeEventSeries", IncomeEventSeriesSchema);