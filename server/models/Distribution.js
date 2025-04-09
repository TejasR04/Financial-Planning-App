const mongoose = require("mongoose");

const DistributionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["fixed", "normal", "uniform"],
      required: true,
    },
    value: { type: Number },
    mean: { type: Number },
    stdev: { type: Number },
    lower: { type: Number },
    upper: { type: Number },
  },
  { _id: false }
);

module.exports = DistributionSchema;
