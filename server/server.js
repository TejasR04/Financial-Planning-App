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

app.get('/test/InvestmentType', async (req, res) => {
    try {
      const investmentTypes = await InvestmentType.find();
      res.json(investmentTypes);
    } catch (err) {
      console.error("Failed to fetch investment types:", err);
      res.status(500).json({ message: "Failed to fetch investment types", error: err });
    }
});

app.post('/test/Investment', async (req, res) => {
    const {investmentType, value, taxStatus} = req.body;
    try {
        const newInvestment = new Investment({
            investmentType: investmentType,
            value: value,
            taxStatus: taxStatus,
        })
        const savedInvestment = await newInvestment.save();
        res.status(201).json(savedInvestment);
    } catch (error) {
        res.status(500).json({message: "Error saving investment", error});
    }
});

app.post('/test/User', async (req, res) => {
    const {name, email} = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log("User already exists:", existingUser.email);
            return res.status(200).json(existingUser);
          }
        const newUser = new User({
            name: name,
            email: email,
            scenario: [],
        })
        const savedUser = await newUser.save();
        res.status(201).json(savedUser);
    } catch (error) {
        res.status(500).json({message: "Error saving user", error});
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});