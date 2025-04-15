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
const EventSeries = require('./models/EventSeries');

const models = {
    ExpenseEventSeries: require('./models/ExpenseEventSeries'),
    IncomeEventSeries: require('./models/IncomeEventSeries'),
    InvestEventSeries: require('./models/InvestEventSeries'),
    RebalanceEventSeries: require('./models/RebalanceEventSeries'),
};

app.use(express.json());
app.use(cors());

<<<<<<< Updated upstream
app.post('/test/InvestmentType', async (req, res) => {
    console.log("Test Investment Type: ", req.body);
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
        console.log("✅ InvestmentType saved:", savedInvestmentType);
        res.status(201).json(savedInvestmentType);
    } catch (error) {
        console.error("❌ Error saving investment type:", error);
        res.status(500).json({message: "Error saving investment type", error});
=======
app.post("/test/InvestmentType", async (req, res) => {
    const { name, description, expenseRatio, expectedAnnualIncome, expectedAnnualReturn, taxability } = req.body;
    console.log(req.body);

    try {
        const newInvestmentType = new InvestmentType({
            name: name,
            description: description,
            expenseRatio: expenseRatio,
            expectedAnnualIncome: expectedAnnualIncome,
            expectedAnnualReturn: expectedAnnualReturn,
            taxability: taxability,
        });
        const savedInvestmentType = await newInvestmentType.save();
        res.status(201).json(savedInvestmentType);
    } catch (error) {
        res.status(500).json({message: "Error saving investment type", error});
        console.error("Error saving investment type:", error.errors || error);

>>>>>>> Stashed changes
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

// Add investments when editing a scenario **EDITING NOT IMPLEMENTED**
app.post('/test/Scenario/:scenarioId/Investment', async (req, res) => {
    const { scenarioId } = req.params;
    const {investmentType, value, taxStatus} = req.body;
    try {
        const scenario = await Scenario.findById(scenarioId);
        if (!scenario) {
            return res.status(404).json({ message: "Scenario not found" });
        }
        scenario.investments.push({
            investmentType: investmentType,
            value: value,
            taxStatus: taxStatus,
        });
        
        await scenario.save();
        const newInvestment = scenario.investments[scenario.investments.length - 1];
        res.status(201).json(newInvestment);
    } catch (error) {
        res.status(500).json({message: "Error adding investment to scenario", error});
    }
});

app.post('/test/Scenario', async (req, res) => {
    try {
        const newScenario = new Scenario(req.body);
        const savedScenario = await newScenario.save();
        res.status(201).json(savedScenario);
    } catch (error) {
        res.status(500).json({message: "Error creating scenario", error});
    }
});

app.get('/test/Scenario/:scenarioId', async (req, res) => {
    try {
        const scenario = await Scenario.findById(req.params.scenarioId)
            .populate('investmentTypes')
            .populate('eventSeries');
        if (!scenario) {
            return res.status(404).json({ message: "Scenario not found" });
        }
        res.json(scenario);
    } catch (error) {
        res.status(500).json({message: "Error fetching scenario", error});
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

// TO DO: validate fields for start and duration 
app.post('/test/EventSeries', async (req, res) => {
    const {name, description, start, duration, type, specifications} = req.body;
    console.log("Request Body: ", req.body);
    try {
        const newEventSeries = new EventSeries({
            name: name,
            description: description, 
            start: start || { type: 'EventStart', distribution: 'Uniform', event: ''},
            duration: duration || 10, 
            type: type,
            specifications: specifications,
        })
        const savedEventSeries = await newEventSeries.save();
        res.status(201).json(savedEventSeries)
    } catch (error) {
        console.error("Error saving EventSeries:", error);
        res.status(500).json({message: "Error saving event series", error});
    }
});

app.get("/test/EventSeries", async (req, res) => {
    try {
        const eventSeries = await EventSeries.find();
        res.json(eventSeries);
    } catch (error) {
        console.error("Error fetching event series:", error);
        res.status(500).json({ message: "Server error" });
    }
});

app.get("/test/Investment", async (req, res) => {
    try {
        const investments = await Investment.find().populate("investmentType");
        res.json(investments);
    } catch (error) {
        console.error("Error fetching investments:", error);
        res.status(500).json({ message: "Server error" });
    }
});

app.get("/IncomeEventSeries", async (req, res) => {
    const { spec } = req.query;

    try {
        const incomeEvent = await models.IncomeEventSeries.findById(spec); 
        if (!incomeEvent) {
            return res.status(404).json({ message: "Income event not found" });
        }
        res.json({ initialAmount: incomeEvent.initialAmount });
    } catch (error) {
        console.error("Error fetching income event:", error);
        res.status(500).json({ message: "Server error" }); 
    }
});


app.get("/ExpenseEventSeries", async (req, res) => {
    const { spec } = req.query;

    try {
        const expenseEvent = await models.ExpenseEventSeries.findById(spec); 
        if (!expenseEvent) {
            return res.status(404).json({ message: "Expense event not found" });
        }
        res.json(expenseEvent);
    } catch (error) {
        console.error("Error fetching expense event:", error);
        res.status(500).json({ message: "Server error" }); 
    }
});


app.get('/test/:type', async (req, res) => {
    const { type } = req.params;
    const Model = models[type];
  
    if (!Model) {
      return res.status(400).json({ message: `Invalid type: ${type}` });
    }
  
    try {
      const specs = await Model.find();
      res.status(200).json(specs);
    } catch (error) {
      res.status(500).json({ message: `Failed to fetch specs for ${type}`, error });
    }
});

app.post('/test/:type', async (req, res) => {
    const { type } = req.params;
    const Model = models[type];
  
    if (!Model) {
        return res.status(400).json({ message: `Invalid type: ${type}` });
    }
  
    try {
        const spec = new Model(req.body);
        const savedSpec = await spec.save();
        res.status(201).json(savedSpec);
    } catch (error) {
        console.error(`Error creating ${type}:`, error);
        res.status(500).json({ message: `Failed to create ${type}`, error });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});