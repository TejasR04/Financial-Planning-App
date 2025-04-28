const express = require("express");
const app = express();

app.use(express.json());
app.use("/test", require("./controllers/investmentController.js"));

module.exports = app;
