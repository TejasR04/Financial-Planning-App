const mongoose = require("mongoose");

// TODO: type needs to agree with schema name
const EventSeriesSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: false },
  start: { type: Object, required: true },
  duration: { type: Object, required: true },
  type: {
    type: String,
    enum: [
      "IncomeEventSeries",
      "ExpenseEventSeries",
      "InvestEventSeries",
      "RebalanceEventSeries",
    ],
    required: true,
  },
  specifications: { type: mongoose.Schema.Types.Mixed, required: true },
});

module.exports = mongoose.model("EventSeries", EventSeriesSchema);
