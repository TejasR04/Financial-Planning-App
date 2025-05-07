const cors = require("cors");
const app = require("./app");
const { spawn } = require("child_process");
const path = require("path");

module.exports = app;
const PORT = 8000;
const multer = require("multer");
const upload = multer();
const scenarioImportExport = require("./utils/scenarioImportExport");
const { runSimulation } = require("./simulation");

const mongoose = require("mongoose");
const mongoDB = "mongodb://127.0.0.1:27017/test";

const InvestmentType = require("./models/InvestmentType");
const Investment = require("./models/Investment");
const Scenario = require("./models/Scenario");
const User = require("./models/User");
const EventSeries = require("./models/EventSeries");

const models = {
  ExpenseEventSeries: require("./models/ExpenseEventSeries"),
  IncomeEventSeries: require("./models/IncomeEventSeries"),
  InvestEventSeries: require("./models/InvestEventSeries"),
  RebalanceEventSeries: require("./models/RebalanceEventSeries"),
};

app.use(cors());

function runPythonScript(scriptName) {
  return new Promise((resolve, reject) => {
    const projectRoot = path.join(__dirname, "..");
    const scriptPath = path.join(projectRoot, scriptName);
    const pythonExecutable = "python";
    console.log(`Executing: ${pythonExecutable} ${scriptPath} in ${projectRoot}...`); // Log execution details including cwd

    const pythonProcess = spawn(pythonExecutable, [scriptPath], { cwd: projectRoot });

    let stdout = "";
    let stderr = "";

    pythonProcess.stdout.on("data", (data) => {
      stdout += data.toString();
      console.log(`[${scriptName} stdout]: ${data.toString().trim()}`);
    });

    pythonProcess.stderr.on("data", (data) => {
      stderr += data.toString();
      console.error(`[${scriptName} stderr]: ${data.toString().trim()}`);
    });
    pythonProcess.on("close", (code) => {
      console.log(`[${scriptName}] exited with code ${code}`);
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(
          new Error(
            `Script ${scriptName} failed with code ${code}.\nStderr: ${stderr}`
          )
        );
      }
    });

    pythonProcess.on("error", (err) => {
      console.error(`Failed to start script ${scriptName}:`, err);
      reject(err);
    });
  });
}

async function ensureDataExists() {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.log("Connecting to MongoDB for data check...");
      await mongoose.connect(mongoDB);
      console.log("MongoDB connected for data check.");
    } else {
      console.log("MongoDB connection already established.");
    }

    const db = mongoose.connection.db;
    const fedYear = new Date().getFullYear() - 1;
    console.log(`Checking for data for year: ${fedYear}`);

    const federalTaxesCollection = db.collection("federal_taxes");
    const taxDataExists = await federalTaxesCollection.findOne({
      year: fedYear,
    });
    if (!taxDataExists) {
      console.log(
        `Federal tax data for ${fedYear} not found. Running scraper...`
      );
      await runPythonScript("federal_tax_scraper.py");
      console.log(`Federal tax scraper finished.`);
    } else {
      console.log(`Federal tax data for ${fedYear} already exists.`);
    }
    const rmdTableCollection = db.collection("rmd_tables");
    const rmdYear = new Date().getFullYear();
    const rmdDataExists = await rmdTableCollection.findOne({
      year: rmdYear,
    });
    if (!rmdDataExists) {
      console.log(
        `RMD table data for ${rmdYear} not found. Running scraper...`
      );
      await runPythonScript("rmd_table_scraper.py");
      console.log(`RMD table scraper finished.`);
    } else {
      console.log(`RMD table data for ${rmdYear} already exists.`);
    }
  } catch (error) {
    console.error("Error during data check/population:", error);
  }
}

app.post("/api/scenario/:id/simulate", async (req, res) => {
  const { id } = req.params;
  const numSimulations = Number(req.body.numSimulations) || 1;
  const allOutputs = [];

  console.log(`[API] Received request to simulate scenario: ${id}`);
  try {
    // Ensure the scenario exists before simulating (optional but good practice)
    const scenarioExists = await Scenario.findById(id);
    if (!scenarioExists) {
      console.log(`[API] Scenario ${id} not found for simulation.`);
      return res.status(404).json({ message: "Scenario not found" });
    }
    console.log(`[API] Scenario ${id} found. Proceeding with simulation.`);
    console.log("Scenario data for simulation:", JSON.stringify(scenarioExists, null, 2));

    for (let i = 0; i < numSimulations; i++) {
      const result = await runSimulation(id);
      if (
        Array.isArray(result.outputs) &&
        Array.isArray(result.outputs[0]) &&
        Array.isArray(result.outputs[0][0])
      ) {
        for (const outer of result.outputs) {
          for (const run of outer) {
            allOutputs.push(run);
          }
        }
      }
      else if (
        Array.isArray(result.outputs) &&
        Array.isArray(result.outputs[0])
      ) {
        for (const run of result.outputs) {
          allOutputs.push(run);
        }
      }
      else {
        allOutputs.push(result.outputs);
      }
    }

    console.log(`[API] Simulation successful for scenario: ${id}. Returning ${allOutputs.length} years of data.`);
    // Send back the results (outputs array)
    res.status(200).json(allOutputs);
  } catch (error) {
    console.error(`[API] Error running simulation for scenario ${id}:`, error);
    res.status(500).json({ message: "Error running simulation", error: error.message });
  }
});

app.post(
  "/api/scenario/import",
  upload.single("file"),
  scenarioImportExport.importScenario
);

// Export scenario to YAML
app.get("/api/scenario/:id/export", scenarioImportExport.exportScenario);

app.post("/test/InvestmentType", async (req, res) => {
  const {
    name,
    description,
    expenseRatio,
    expectedAnnualIncome,
    expectedAnnualReturn,
    taxability,
  } = req.body;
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
    res.status(500).json({ message: "Error saving investment type", error });
    console.error("Error saving investment type:", error.errors || error);
  }
});

app.get("/test/InvestmentType", async (req, res) => {
  try {
    const investmentTypes = await InvestmentType.find();
    res.json(investmentTypes);
  } catch (err) {
    console.error("Failed to fetch investment types:", err);
    res
      .status(500)
      .json({ message: "Failed to fetch investment types", error: err });
  }
});

// Add investments when editing a scenario **EDITING NOT IMPLEMENTED**
app.post("/test/Scenario/:scenarioId/Investment", async (req, res) => {
  const { scenarioId } = req.params;
  const { investmentType, value, taxStatus } = req.body;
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
    res
      .status(500)
      .json({ message: "Error adding investment to scenario", error });
  }
});

// GET all scenarios
// app.get("/test/Scenario", async (req, res) => {
//   try {
//     const scenarios = await Scenario.find().sort({ createdAt: -1 });
//     res.status(200).json(scenarios);
//   } catch (error) {
//     res.status(500).json({ message: "Error fetching scenarios", error });
//   }
// });

// GET all scenarios accessible to the user
app.get("/test/Scenario", async (req, res) => {
  const userEmail = (req.query.userEmail || "").trim().toLowerCase();
  if (!userEmail) {
    try {
      const scenarios = await Scenario.find().sort({ createdAt: -1 });
      res.status(200).json(scenarios);
    } catch (error) {
      res.status(500).json({ message: "Error fetching scenarios", error });
    }
  }
  try {
    const scenarios = await Scenario.find({
      $or: [
        { owner: userEmail },
        { readAccess: userEmail },
        { writeAccess: userEmail }
      ]
    }).sort({ createdAt: -1 });
    res.status(200).json(scenarios);
  } catch (error) {
    res.status(500).json({ message: "Error fetching scenarios", error });
  }
});

app.post("/test/Scenario/:id/access", async (req, res) => {
  const { readAccess, writeAccess } = req.body;
  try {
    const scenario = await Scenario.findById(req.params.id);
    if (!scenario) return res.status(404).json({ message: "Scenario not found" });
    scenario.readAccess = readAccess;
    scenario.writeAccess = writeAccess;
    await scenario.save();
    res.status(200).json(scenario);
  } catch (error) {
    res.status(500).json({ message: "Error updating access", error });
  }
});

// GET single scenario by ID
app.get("/test/Scenario/:id", async (req, res) => {
  try {
    const scenario = await Scenario.findById(req.params.id);
    if (!scenario) {
      return res.status(404).json({ message: "Scenario not found" });
    }
    res.status(200).json(scenario);
  } catch (error) {
    res.status(500).json({ message: "Error fetching scenario", error });
  }
});

// POST new scenario
app.post("/test/Scenario", async (req, res) => {
  console.log("Received request to create scenario:", req.body);
  try {
    const newScenario = new Scenario(req.body);
    const savedScenario = await newScenario.save();
    res.status(201).json(savedScenario);
  } catch (error) {
    console.error("Error creating scenario:", error);
    res.status(500).json({ message: "Error creating scenario", error });
  }
});

app.post("/test/Investment", async (req, res) => {
  try {
    const { investmentType, value, taxStatus } = req.body;

    // Validate the input data
    if (!investmentType || value === undefined || !taxStatus) {
      return res
        .status(400)
        .json({ message: "Missing required fields for investment" });
    }

    const newInvestment = new Investment({
      investmentType,
      value: parseFloat(value),
      taxStatus,
    });

    const savedInvestment = await newInvestment.save();
    console.log(`Created investment with ID: ${savedInvestment._id}`);
    res.status(201).json(savedInvestment);
  } catch (error) {
    console.error("Error creating investment:", error);
    res
      .status(500)
      .json({ message: "Error creating investment", error: error.message });
  }
});

app.get("/test/Scenario/:scenarioId", async (req, res) => {
  try {
    const scenario = await Scenario.findById(req.params.scenarioId)
      .populate("investmentTypes")
      .populate("eventSeries");
    if (!scenario) {
      return res.status(404).json({ message: "Scenario not found" });
    }
    res.json(scenario);
  } catch (error) {
    res.status(500).json({ message: "Error fetching scenario", error });
  }
});

// PUT route to update a scenario
app.put("/test/Scenario/:id", async (req, res) => {
  try {
    const updatedScenario = await Scenario.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedScenario) {
      return res.status(404).json({ message: "Scenario not found" });
    }

    res.status(200).json(updatedScenario);
  } catch (error) {
    console.error("Error updating scenario:", error);
    res.status(500).json({ message: "Error updating scenario", error });
  }
});

app.post("/test/User", async (req, res) => {
  const { name, email } = req.body;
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
    });
    const savedUser = await newUser.save();
    res.status(201).json(savedUser);
  } catch (error) {
    res.status(500).json({ message: "Error saving user", error });
  }
});

// TO DO: validate fields for start and duration
app.post("/test/EventSeries", async (req, res) => {
  const { name, description, start, duration, type, specifications } = req.body;
  try {
    const newEventSeries = new EventSeries({
      name: name,
      description: description,
      start: start || {
        type: "EventStart",
        distribution: "Uniform",
        event: "",
      },
      duration: duration || 10,
      type: type,
      specifications: specifications,
    });
    const savedEventSeries = await newEventSeries.save();
    res.status(201).json(savedEventSeries);
  } catch (error) {
    console.error("Error saving EventSeries:", error);
    res.status(500).json({ message: "Error saving event series", error });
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

app.delete("/test/EventSeries/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log("Deleting event series with ID:", id);
    const deletedEventSeries = await EventSeries.findByIdAndDelete(id);

    if (!deletedEventSeries) {
      return res.status(404).json({ message: "Event series not found" });
    }

    // // Also delete the specifications document
    // if (deletedEventSeries.specifications && deletedEventSeries.type) {
    //   const Model = models[deletedEventSeries.type];
    //   if (Model) {
    //     await Model.findByIdAndDelete(deletedEventSeries.specifications);
    //   }
    // }

    res.status(200).json({ message: "Event series deleted successfully" });
  } catch (error) {
    console.error("Error deleting event series:", error);
    res.status(500).json({ message: "Error deleting event series", error });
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

app.get("/test/:type", async (req, res) => {
  const { type } = req.params;
  const Model = models[type];

  if (!Model) {
    return res.status(400).json({ message: `Invalid type: ${type}` });
  }

  try {
    const specs = await Model.find();
    res.status(200).json(specs);
  } catch (error) {
    res
      .status(500)
      .json({ message: `Failed to fetch specs for ${type}`, error });
  }
});

app.post("/test/:type", async (req, res) => {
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

async function startServer() {
    await mongoose.connect(mongoDB);
    await ensureDataExists(); 

    if (require.main === module) {
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    }
}

// call the function to start the process
startServer().catch(err => {
    console.error("Failed to start server:", err);
    process.exit(1);
});
