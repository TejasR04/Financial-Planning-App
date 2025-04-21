const mongoose = require("mongoose");
const Investment = require("./Investment");

const UserSchema = new mongoose.Schema({
  name: { type: "String", required: true },
  email: { type: "String", required: true, unique: true },
  scenarios: [
    { type: mongoose.Schema.Types.ObjectId, ref: "Scenario", required: true },
  ],
});

module.exports = mongoose.model("User", UserSchema);
