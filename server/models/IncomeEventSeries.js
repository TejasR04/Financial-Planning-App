const mongoose = require('mongoose')


const IncomeEventSeriesSchema = new mongoose.Schema({
    initialAmount: {type: Number, required: true},
    expectedChange: {type: Object, required: true}, 
    inflationAdjusted: {type: Boolean, required: true}, 
    userPercent: {type: Number, required: false},
    isSocialSecurity: {type: Boolean, required: true}
});

module.exports = mongoose.model("IncomeEventSeries", IncomeEventSeriesSchema);