const mongoose = require('mongoose')


const RebalanceEventSeriesSchema = new mongoose.Schema({
    isGlidePath: {type: Boolean, required: true},
    strategy: [{type: mongoose.Schema.Types.ObjectId, ref: 'Investment', required: true}],
    fixedPercentages: [{type: Number, required: false}], 
    glidePathStart: [{type: Number, required: false}], 
    glidePathEnd: [{type: Number, required: false}], 
});

module.exports = mongoose.model("RebalanceEventSeries", RebalanceEventSeriesSchema);