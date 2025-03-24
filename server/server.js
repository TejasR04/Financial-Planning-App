const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 8000;

const mongoose = require('mongoose')
const mongoDB = "mongodb://127.0.0.1:27017/test";
mongoose.connect(mongoDB);

const InvestmentType = require("./models/InvestmentType");
const Investment = require("./models/Investment");
const Scenario = require("./models/Scenario");
const User = require("./models/User");

app.use(express.json());
app.use(cors());

app.post('/test/InvestmentType', async (req, res) => {
    const {name, description, expenseRatio, expectedAnnualIncome, expectedAnnualReturn, taxability} = req.body;
    console.log("🔍 Incoming request body:", req.body);
    try {
        const newInvestmentType = new InvestmentType({
            name: name, 
            description: description,
            expenseRatio: expenseRatio,
            expectedAnnualIncome: expectedAnnualIncome,
            expectedAnnualReturn: expectedAnnualReturn, 
            taxability: taxability,
        })
        const savedInvestmentType = await newInvestmentType.save();
        res.status(201).json(savedInvestmentType);
    } catch (error) {
        res.status(500).json({message: "Error saving investment type", error});
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });