const mongoose = require("mongoose");

const RebalanceEventSeriesSchema = new mongoose.Schema({
  isGlidePath: { type: Boolean, default: false },
  strategy: [{ type: String }],
  fixedPercentages: [{ type: Number, required: false }],
  glidePathStart: [{ type: Number, required: false }],
  glidePathEnd: [{ type: Number, required: false }],
});

module.exports = mongoose.model(
  "RebalanceEventSeries",
  RebalanceEventSeriesSchema
);
