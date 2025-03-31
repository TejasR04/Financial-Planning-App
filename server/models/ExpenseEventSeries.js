const mongoose = require('mongoose')


const ExpenseEventSeriesSchema = new mongoose.Schema({
    initialAmount: {type: Number, required: true},
    expectedChange: {type: Object, required: true}, 
    inflationAdjusted: {type: Boolean, required: true}, 
    userPercent: {type: Number, required: false},
    isDiscretionary: {type: Boolean, required: true}
});

module.exports = mongoose.model("ExpenseEventSeries", ExpenseEventSeriesSchema);