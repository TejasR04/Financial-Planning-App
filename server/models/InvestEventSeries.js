const mongoose = require('mongoose')


const InvestEventSeriesSchema = new mongoose.Schema({
    isGlidePath: {type: Boolean, required: true},
    strategy: [{type: mongoose.Schema.Types.ObjectId, ref: 'Investment', required: true}],
    fixedPercentages: [{type: Number, required: false}], 
    glidePathStart: [{type: Number, required: false}], 
    glidePathEnd: [{type: Number, required: false}], 
    maximumCash: {type: Number, required: true},
});

module.exports = mongoose.model("InvestEventSeries", InvestEventSeriesSchema);