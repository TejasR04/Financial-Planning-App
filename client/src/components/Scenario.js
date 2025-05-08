import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { ObjectId } from 'bson';
import "../stylesheets/Scenario.css";

import DistributionSelector, {
  createDistributionState,
  validateDistributionState,
} from "./DistributionSelector";
import CreateEventSeries from "./EventSeries";

import yaml from "js-yaml";
import YAML from "yaml";
import CreateInvestmentType from "./InvestmentType";

export default function CreateScenario() {
  const user = JSON.parse(localStorage.getItem("user"));
  const navigate = useNavigate();
  const statesList = [
    "AL",
    "AK",
    "AZ",
    "AR",
    "CA",
    "CO",
    "CT",
    "DE",
    "FL",
    "GA",
    "HI",
    "ID",
    "IL",
    "IN",
    "IA",
    "KS",
    "KY",
    "LA",
    "ME",
    "MD",
    "MA",
    "MI",
    "MN",
    "MS",
    "MO",
    "MT",
    "NE",
    "NV",
    "NH",
    "NJ",
    "NM",
    "NY",
    "NC",
    "ND",
    "OH",
    "OK",
    "OR",
    "PA",
    "RI",
    "SC",
    "SD",
    "TN",
    "TX",
    "UT",
    "VT",
    "VA",
    "WA",
    "WV",
    "WI",
    "WY",
  ];

  // Basic state
  const [name, setName] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [financialGoal, setFinancialGoal] = useState("");
  const [spouseBirthYear, setSpouseBirthYear] = useState("");
  const [isMarried, setIsMarried] = useState(false);
  // const [userLifeExpectancy, setUserLifeExpectancy] = useState(false);
  // const [userLifeExpectancyValue, setUserLifeExpectancyValue] = useState("");
  // const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
  // const [spouseLifeExpectancyValue, setSpouseLifeExpectancyValue] =
  //   useState("");
  // const [fixedInflationAssumption, setFixedInflationAssumption] =
  //   useState(false);
  // const [inflationPercentage, setInflationPercentage] = useState("");
  const [rothEnabled, setRothEnabled] = useState(false);
  const [activeSection, setActiveSection] = useState("basic");
  const [yamlFile, setYamlFile] = useState(null);
  const [yamlError, setYamlError] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [stateTaxData, setStateTaxData] = useState(null);
  const [taxBrackets, setTaxBrackets] = useState(null);
  const [selectedState, setSelectedState] = useState("");
  const [rothConversionStrategyState, setRothConversionStrategyState] =
    useState([]);
  const [rmdStrategyState, setRmdStrategyState] = useState([]);

  const lifeExpectancyDistribution = createDistributionState();
  const spouseLifeExpectancyDistribution = createDistributionState();
  const [lifeExpectancy, setLifeExpectancy] = useState({
    type: "Fixed Value",
    fixedValue: "",
    uniformStart: "",
    uniformEnd: "",
    normalMean: "",
    normalStdDev: "",
  });
  const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState({
    type: "Fixed Value",
    fixedValue: "",
    uniformStart: "",
    uniformEnd: "",
    normalMean: "",
    normalStdDev: "",
  });
  const [inflationAssumption, setInflationAssumption] = useState({
    type: "Fixed Value",
    fixedValue: "3",
    uniformStart: "",
    uniformEnd: "",
    normalMean: "",
    normalStdDev: "",
  });

  // Event Series state
  const startYearDistribution = createDistributionState();
  const durationDistribution = createDistributionState();
  const incomeESExpectedChangeDistribution = createDistributionState();
  const expenseESExpectedChangeDistribution = createDistributionState();
  const [incomeESExpectedChangeFixed, setIncomeESExpectedChangeFixed] =
    useState(false);
  const [expenseESExpectedChangeFixed, setExpenseESExpectedChangeFixed] =
    useState(false);

  // Handle YAML file upload
  const handleYamlFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setYamlFile(file);
      console.log("File uploaded successfully:", file);
      parseYamlFile(file);
      const existingFiles = JSON.parse(localStorage.getItem('uploadedYamlFiles')) || [];
      const updatedFiles = [...existingFiles, { name: file.name, lastModified: file.lastModified }];
      localStorage.setItem('uploadedYamlFiles', JSON.stringify(updatedFiles));
    }
  };

  const findStringInYaml = async (searchString) => {
    try {
      const response = await fetch("/stateTaxBrackets.yaml");
      if (!response.ok) {
        console.error("Failed to fetch YAML file");
        return;
      }

      const text = await response.text();
      const data = YAML.parse(text);

      // Convert to string for a simple search
      const yamlString = JSON.stringify(data);
      if (yamlString.includes(searchString)) {
        setTaxBrackets(searchString);
      } else {
        setTaxBrackets(null);
      }
    } catch (error) {
      console.error("Error reading or parsing YAML file:", error);
      setTaxBrackets(null);
    }
  };

  useEffect(() => {
    findStringInYaml(selectedState);
  }, [selectedState]); // Add selectedState as a dependency

  const parseYamlFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const yamlContent = yaml.load(e.target.result); // Parse the YAML content
        console.log("Parsed YAML:", yamlContent); // Log the parsed YAML content

        // Check if the YAML is an array
        if (!Array.isArray(yamlContent)) {
          alert("Invalid YAML file format. Please upload a valid YAML file.");
          console.log(
            "Invalid YAML file format. Please upload a valid YAML file."
          );
          setYamlError(
            "Invalid YAML file format. Please upload a valid YAML file."
          );
          return; // Stop further processing
        }

        let stateFound = false; // To track if selectedState is found

        // Loop through each state entry to check if it has the required fields
        for (let i = 0; i < yamlContent.length; i++) {
          const state = yamlContent[i];

          // Check if the state has a 'state' field
          if (!state.state) {
            alert(`Invalid YAML file format. Please upload a valid YAML file.`);
            console.log(
              `Invalid YAML file format. Please upload a valid YAML file.`
            );
            setYamlError(
              `Invalid YAML file format. Please upload a valid YAML file.`
            );
            return;
          }

          // Check if this state matches the selectedState
          if (state.state === selectedState) {
            stateFound = true; // Mark as found
          }

          // Check if singleIncomeTaxBrackets and marriedIncomeTaxBrackets exist and are arrays
          if (
            !Array.isArray(state.singleIncomeTaxBrackets) ||
            !Array.isArray(state.marriedIncomeTaxBrackets)
          ) {
            alert(`Invalid YAML file format. Please upload a valid YAML file.`);
            console.log(
              `Invalid YAML file format. Please upload a valid YAML file.`
            );
            setYamlError(
              `Invalid YAML file format. Please upload a valid YAML file.`
            );
            return;
          }

          // Function to check if each bracket has the required fields
          const checkBrackets = (brackets, bracketType) => {
            for (let j = 0; j < brackets.length; j++) {
              const bracket = brackets[j];

              // Check if 'rate', 'lower', 'upper' fields exist and are valid numbers
              if (
                typeof bracket.rate !== "number" ||
                typeof bracket.lower !== "number" ||
                (typeof bracket.upper !== "number" &&
                  bracket.upper !== "infinity")
              ) {
                alert(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                console.log(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                setYamlError(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                return false; // Stop further checking
              }

              // Check if 'fixedAmount' is present and is a number (it should be optional)
              if (
                bracket.fixedAmount &&
                typeof bracket.fixedAmount !== "number"
              ) {
                alert(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                console.log(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                setYamlError(
                  `Invalid YAML file format. Please upload a valid YAML file.`
                );
                return false; // Stop further checking
              }

              // Special check for 'upper' being 'infinity'
              if (bracket.upper === "infinity") {
                // Allow 'infinity' as a valid value
                continue;
              }
            }
            return true;
          };

          // Check if the single and married tax brackets are correct
          if (
            !checkBrackets(
              state.singleIncomeTaxBrackets,
              "singleIncomeTaxBrackets"
            ) ||
            !checkBrackets(
              state.marriedIncomeTaxBrackets,
              "marriedIncomeTaxBrackets"
            )
          ) {
            return; // If there's an error in the brackets, stop processing
          }
        }

        // If selectedState was found, set tax brackets accordingly
        if (stateFound) {
          console.log(`State ${selectedState} is found in the YAML file.`);
        } else {
          alert(`State ${selectedState} is not found in the YAML file.`);
          console.log(`State ${selectedState} is not found in the YAML file.`);
          setYamlError(`State ${selectedState} is not found in the YAML file.`);
          return;
        }

        // If everything is fine, clear any error message
        setYamlError("");
      } catch (error) {
        console.error("Error parsing YAML:", error);
        setYamlError(
          "Invalid YAML file format. Please upload a valid YAML file."
        );
      }
    };
    reader.readAsText(file);
  };

  // investment type state
  const [newInvestmentType, setNewInvestmentType] = useState({
    name: "",
    description: "",
    expenseRatio: "",
    taxability: "Taxable",
    expectedAnnualIncome: { isFixed: true, value: {} },
    expectedAnnualReturn: { isFixed: true, value: {} },
  });

  const itIncomeDistribution = createDistributionState();
  const itReturnDistribution = createDistributionState();

  // Investment related state
  const [investmentTypes, setInvestmentTypes] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [newInvestment, setNewInvestment] = useState({
    investmentType: "",
    value: "",
    taxStatus: "Non Retirement",
  });

  // eventseries state
  const [eventSeries, setEventSeries] = useState([]);
  const [newEventSeries, setNewEventSeries] = useState({
    name: "",
    description: "",
    start: {
      type: "",
      distribution: null,
      event: null,
    },
    duration: null,
    type: "",
    specifications: null,
    // Income-specific fields
    incomeDetails: {
      initialAmount: "",
      expectedChange: {
        type: "fixed",
        value: {},
      },
      inflationAdjusted: false,
      userPercent: "",
      isSocialSecurity: false,
    },
    expenseDetails: {
      initialAmount: "",
      expectedChange: {
        type: "fixed",
        value: {},
      },
      inflationAdjusted: false,
      userPercent: "",
      isDiscretionary: false,
    },
    investDetails: {
      isGlidePath: false,
      strategy: [],
      fixedPercentages: [],
      glidePathStart: [],
      glidePathEnd: [],
      maximumCash: "",
    },
    rebalanceDetails: {
      isGlidePath: false,
      strategy: [],
      fixedPercentages: [],
      glidePathStart: [],
      glidePathEnd: [],
    },
  });

  // Strategies state
  const [spendingStrategy, setSpendingStrategy] = useState([]);
  const [withdrawalStrategy, setWithdrawalStrategy] = useState([]);
  const [discretionaryEvents, setDiscretionaryEvents] = useState([]);

  const [rothStartAge, setRothStartAge] = useState("");
  const [rothEndAge, setRothEndAge] = useState("");

  // useEffect(() => {
  //   setWithdrawalStrategy(investments.map((inv) => inv.id));
  // }, [investments]);

  useEffect(() => {
    setWithdrawalStrategy(investments.map((inv) => inv._id));
    console.log("Updated withdrawalStrategy:", investments.map((inv) => inv._id));
  }, [investments]);

  useEffect(() => {
    if (eventSeries.length > 0) {
      console.log("=== PROCESSING EVENT SERIES FOR DISCRETIONARY EXPENSES ===");
      
      // Filter for expense event series with isDiscretionary flag
      const discretionaryEvents = eventSeries.filter(
        (event) => 
          event.type === "ExpenseEventSeries" &&
          event.specifications?.isDiscretionary === true
      );
      
      console.log("Found discretionary events:", discretionaryEvents.length);
      
      // Create enriched events with names
      const enrichedEvents = discretionaryEvents.map((event) => ({
        ...event,
        _id: event._id,
        eventSeriesName: event.name || "(Unnamed Event Series)",
        eventSeriesId: event._id,
      }));
      
      // Update discretionary events state
      setDiscretionaryEvents(enrichedEvents);
      
      // Build a complete spending strategy with all discretionary events
      if (enrichedEvents.length > 0) {
        // Get all event IDs
        const allEventIds = enrichedEvents.map((event) => event._id);

        // Find missing IDs (events that are not in the strategy yet)
        const existingIdSet = new Set(spendingStrategy);
        const missingIds = allEventIds.filter((id) => !existingIdSet.has(id));

        // If we have any missing IDs, add them to the strategy
        if (missingIds.length > 0) {
          console.log("Adding new discretionary events to strategy:", missingIds);
          setSpendingStrategy([...spendingStrategy, ...missingIds]);
        }
      }
    }
  }, [eventSeries]); // Dependency on eventSeries so it updates when new events are added

  const handleEventSeriesDeleted = (deletedId) => {
    console.log(
      "Event series deleted, removing from spending strategy:",
      deletedId
    );

    // Remove the deleted event ID from spendingStrategy
    setSpendingStrategy((currentStrategy) =>
      currentStrategy.filter((id) => id !== deletedId)
    );

    // Also remove it from discretionaryEvents to prevent it from being re-added
    setDiscretionaryEvents((currentEvents) =>
      currentEvents.filter((event) => event._id !== deletedId)
    );
  };

  // Add this useEffect to synchronize strategy arrays with pre-tax investments
  useEffect(() => {
    // Only run if we have loaded investments
    if (investments.length > 0) {
      // Get all pre-tax retirement investments
      const preTaxInvestments = investments
        .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
        .map((inv) => inv._id);

      // If we have pre-tax investments
      if (preTaxInvestments.length > 0) {
        // Ensure Roth conversion strategy has correct length
        if (rothConversionStrategyState.length !== preTaxInvestments.length) {
          // Create a new array with all IDs from both sources
          const allIds = new Set([
            ...rothConversionStrategyState,
            ...preTaxInvestments,
          ]);
          // Take only as many as we need, prioritizing existing order
          const newStrategy = [...allIds].slice(0, preTaxInvestments.length);
          // If new strategy is different, update it
          if (
            JSON.stringify(newStrategy) !==
            JSON.stringify(rothConversionStrategyState)
          ) {
            setRothConversionStrategyState(newStrategy);
          }
        }

        // Ensure RMD strategy has correct length
        if (rmdStrategyState.length !== preTaxInvestments.length) {
          // Create a new array with all IDs from both sources
          const allIds = new Set([...rmdStrategyState, ...preTaxInvestments]);
          // Take only as many as we need, prioritizing existing order
          const newStrategy = [...allIds].slice(0, preTaxInvestments.length);
          // If new strategy is different, update it
          if (
            JSON.stringify(newStrategy) !== JSON.stringify(rmdStrategyState)
          ) {
            setRmdStrategyState(newStrategy);
          }
        }
      }
    }
  }, [investments, rothConversionStrategyState, rmdStrategyState]);

  // Handle adding a new investment
  const handleAddInvestment = () => {
    if (!newInvestment.investmentType || !newInvestment.value) {
      alert("Please fill in all investment fields");
      return;
    }

    setInvestments([
      ...investments,
      { ...newInvestment, id: Date.now(), _id: new ObjectId().toString() },
    ]);
  };

  // Handle removing an investment
  const handleRemoveInvestment = (id) => {
    setInvestments(investments.filter((investment) => investment.id !== id));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    const currentYear = new Date().getFullYear();

    if (!name || !/^[a-zA-Z\s'-]+$/.test(name)) {
      alert(
        "Please enter a valid name (letters, spaces, hyphens and apostrophes only)"
      );
      return;
    }

    if (parseInt(financialGoal) < 0) {
      alert("Financial goal cannot be less than 0");
      return;
    }
    if (parseInt(birthYear) < 1900 || parseInt(birthYear) > currentYear) {
      alert("Invalid birth year");
      return;
    }

    // if (!validateDistributionState(lifeExpectancyDistribution, 0, 120, "Please enter a valid life expectancy")) {
    //   return;
    // }

    if (isMarried) {
      if (!spouseBirthYear) {
        alert("Please enter spouse's year of birth");
        return;
      }
      if (
        parseInt(spouseBirthYear) < 1900 ||
        parseInt(spouseBirthYear) > currentYear
      ) {
        alert("Invalid spouse birth year");
        return;
      }

      // if (!validateDistributionState(spouseLifeExpectancyDistribution, 0, 120, "Please enter a valid life expectancy")) {
      //   return;
      // }
    }
    if (yamlError) {
      alert(
        "Please select a state or upload a correctly formatted state tax YAML file; otherwise the the financial projections will ignore state income tax."
      );
      setYamlError("");
      return;
    } else if (!selectedState && !yamlFile) {
      alert("Please select a state or upload a formatted state tax YAML file.");
      return;
    } else if (taxBrackets == null && !yamlFile) {
      alert("Please upload a state tax YAML file.");
      return;
    }

    if (
      inflationAssumption.type === "Fixed Value" &&
      (inflationAssumption.fixedValue === "" ||
        isNaN(parseFloat(inflationAssumption.fixedValue)))
    ) {
      alert("Please enter a valid fixed value for inflation assumption.");
      return;
    } else if (
      inflationAssumption.type === "Uniform Distribution" &&
      (inflationAssumption.uniformStart === "" ||
        isNaN(parseFloat(inflationAssumption.uniformStart)) ||
        inflationAssumption.uniformEnd === "" ||
        isNaN(parseFloat(inflationAssumption.uniformEnd)) ||
        parseFloat(inflationAssumption.uniformStart) >=
          parseFloat(inflationAssumption.uniformEnd))
    ) {
      alert(
        "Please enter valid start and end values for uniform inflation assumption, ensuring start is less than end."
      );
      return;
    } else if (
      inflationAssumption.type === "Normal Distribution" &&
      (inflationAssumption.normalMean === "" ||
        isNaN(parseFloat(inflationAssumption.normalMean)) ||
        inflationAssumption.normalStdDev === "" ||
        isNaN(parseFloat(inflationAssumption.normalStdDev)) ||
        parseFloat(inflationAssumption.normalStdDev) <= 0)
    ) {
      alert(
        "Please enter valid mean and positive standard deviation for normal inflation assumption."
      );
      return;
    }

    // Validate Roth conversion strategy if enabled
    if (rothEnabled) {
      const hasEmptySelections = rothConversionStrategyState.some((id) => !id);
      if (hasEmptySelections) {
        alert(
          "Please complete your Roth Conversion Strategy with no empty selections."
        );
        return;
      }
    }

    // Validate RMD strategy
    const hasEmptyRMDSelections = rmdStrategyState.some((id) => !id);
    if (hasEmptyRMDSelections) {
      alert("Please complete your RMD Strategy with no empty selections.");
      return;
    }

    try {
      const embeddedInvestmentsData = investments.map((inv) => ({
        id: inv.id,
        _id: inv._id,
        investmentType: inv.investmentType,
        value: parseFloat(inv.value) || 0,
        taxStatus: inv.taxStatus,
      }));
      // append cashinvestment/type to the list
      const cashInvestmentType = {
        name: "cash",
        description: "cash",
        expenseRatio: 0,
        taxability: true,
        expectedAnnualIncome: {
          metric: "percent",
          value: { type: "fixed", value: 0 },
        },
        expectedAnnualReturn: {
          metric: "fixed",
          value: { type: "fixed", value: 0 },
        },
        _id: new ObjectId().toString(),
      };
      const cashInvestment = {
        id: "cash",
        investmentType: cashInvestmentType._id,
        value: 0,
        taxStatus: "Non Retirement",
      };
      const scenarioData = {
        owner: user?.email,
        readAccess: [],
        writeAccess: [],
        name,
        maritalStatus: isMarried ? "married" : "single",
        birthYear: parseInt(birthYear),
        financialGoal: parseInt(financialGoal),
        residenceState: selectedState,
        investments: [...embeddedInvestmentsData, cashInvestment],
        eventSeries: eventSeries,
        investmentTypes: [...investmentTypes, cashInvestmentType],
        spendingStrategy: spendingStrategy,
        withdrawalStrategy: withdrawalStrategy,
        rothConversionStrategy: rothEnabled
          ? rothConversionStrategyState.filter((id) => id)
          : [],
        rmdStrategy: rmdStrategyState.filter((id) => id),
        rothConversionOpt: rothEnabled,
        rothStartAge: rothEnabled ? parseInt(rothStartAge) || 0 : undefined,
        rothEndAge: rothEnabled ? parseInt(rothEndAge) || 0 : undefined,
      };

      if (lifeExpectancy.type === "Fixed Value") {
        scenarioData.lifeExpectancy = {
          type: "fixed",
          value: lifeExpectancy.fixedValue,
        };
      } else if (lifeExpectancy.type === "Normal Distribution") {
        scenarioData.lifeExpectancy = {
          type: "normal",
          mean: lifeExpectancy.normalMean,
          stdev: lifeExpectancy.normalStdDev,
        };
      } else if (lifeExpectancy.type === "Uniform Distribution") {
        scenarioData.lifeExpectancy = {
          type: "uniform",
          lower: lifeExpectancy.uniformStart,
          upper: lifeExpectancy.uniformEnd,
        };
      }

      if (isMarried) {
        scenarioData.spouseBirthYear = parseInt(spouseBirthYear);
        if (spouseLifeExpectancy.type === "Fixed Value") {
          scenarioData.spouseLifeExpectancy = {
            type: "fixed",
            value: spouseLifeExpectancy.fixedValue,
          };
        } else if (spouseLifeExpectancy.type === "Normal Distribution") {
          scenarioData.spouseLifeExpectancy = {
            type: "normal",
            mean: spouseLifeExpectancy.normalMean,
            stdev: spouseLifeExpectancy.normalStdDev,
          };
        } else if (spouseLifeExpectancy.type === "Uniform Distribution") {
          scenarioData.spouseLifeExpectancy = {
            type: "uniform",
            lower: spouseLifeExpectancy.uniformStart,
            upper: spouseLifeExpectancy.uniformEnd,
          };
        }
      }
      if (inflationAssumption.type === "Fixed Value") {
        scenarioData.inflationAssumption = {
          type: "fixed",
          value: parseFloat(inflationAssumption.fixedValue),
        };
      } else if (inflationAssumption.type === "Normal Distribution") {
        scenarioData.inflationAssumption = {
          type: "normal",
          mean: parseFloat(inflationAssumption.normalMean),
          stdev: parseFloat(inflationAssumption.normalStdDev),
        };
      } else if (inflationAssumption.type === "Uniform Distribution") {
        scenarioData.inflationAssumption = {
          type: "uniform",
          lower: parseFloat(inflationAssumption.uniformStart),
          upper: parseFloat(inflationAssumption.uniformEnd),
        };
      }

      console.log("Sending scenario data:", scenarioData);
      const response = await axios.post(
        "http://localhost:8000/test/Scenario",
        scenarioData
      );
      navigate("/scenariodashboard");
    } catch (error) {
      console.error("Error creating scenario:", error);
      alert("Failed to create scenario. Please try again.");
    }
    console.log("Form submitted successfully");
  };

  // Switch between sections
  const changeSection = (section) => {
    setActiveSection(section);
  };

  // TP: Used Github Copilot to help with formatting of code below and errors we were running into
  // Prompt was "format the return statement with our css file and fix event series issues"
  return (
    <div className="form-container">
      <h2>Create New Scenario</h2>

      {warningMessage && (
        <div className="warning-message">{warningMessage}</div>
      )}
      {/* Section Navigation */}
      <div className="section-navigation">
        <button
          className={`button secondary ${
            activeSection === "basic" ? "active" : ""
          }`}
          onClick={() => changeSection("basic")}
        >
          Basic Info
        </button>
        <button
          className={`button secondary ${
            activeSection === "investmentTypes" ? "active" : ""
          }`}
          onClick={() => changeSection("investmentTypes")}
        >
          Investment Types
        </button>
        <button
          className={`button secondary ${
            activeSection === "investments" ? "active" : ""
          }`}
          onClick={() => changeSection("investments")}
        >
          Investments
        </button>
        <button
          className={`button secondary ${
            activeSection === "eventSeries" ? "active" : ""
          }`}
          onClick={() => changeSection("eventSeries")}
        >
          Event Series
        </button>
        <button
          className={`button secondary ${
            activeSection === "strategies" ? "active" : ""
          }`}
          onClick={() => changeSection("strategies")}
        >
          Strategies
        </button>
        <button
          className={`button secondary ${
            activeSection === "settings" ? "active" : ""
          }`}
          onClick={() => changeSection("settings")}
        >
          Settings
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* BASIC INFORMATION SECTION */}
        {activeSection === "basic" && (
          <div>
            <div className="section-header">Basic Information</div>

            <div className="form-group">
              <label htmlFor="scenario-name" className="form-label">
                {" "}
                Scenario Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="birth-year" className="form-label">
                {" "}
                Year of Birth{" "}
              </label>
              <input
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                type="number"
                className="input-field"
                required
              />
            </div>

            <div style={{ marginTop: "20px" }}>
              <div className="form-label">Life Expectancy</div>
              <DistributionSelector
                state={{
                  type: lifeExpectancy.type,
                  fixedValue: lifeExpectancy.fixedValue,
                  uniformStart: lifeExpectancy.uniformStart,
                  uniformEnd: lifeExpectancy.uniformEnd,
                  normalMean: lifeExpectancy.normalMean,
                  normalStdDev: lifeExpectancy.normalStdDev,
                  setType: (value) =>
                    setLifeExpectancy((prev) => ({ ...prev, type: value })),
                  setFixedValue: (value) =>
                    setLifeExpectancy((prev) => ({
                      ...prev,
                      fixedValue: value,
                    })),
                  setUniformStart: (value) =>
                    setLifeExpectancy((prev) => ({
                      ...prev,
                      uniformStart: value,
                    })),
                  setUniformEnd: (value) =>
                    setLifeExpectancy((prev) => ({
                      ...prev,
                      uniformEnd: value,
                    })),
                  setNormalMean: (value) =>
                    setLifeExpectancy((prev) => ({
                      ...prev,
                      normalMean: value,
                    })),
                  setNormalStdDev: (value) =>
                    setLifeExpectancy((prev) => ({
                      ...prev,
                      normalStdDev: value,
                    })),
                }}
              />
            </div>

            <div style={{ marginTop: "20px" }}>
              <div className="form-label">Marital Status</div>
              <div className="form-group">
                <select
                  onChange={(e) => {
                    setIsMarried(e.target.value === "Married");
                  }}
                  className="input-field"
                >
                  <option>Single</option>
                  <option>Married</option>
                </select>
              </div>
              {isMarried && (
                <div>
                  <div className="form-label">Spouse's Year of Birth</div>
                  <input
                    placeholder="Spouse's Year of Birth"
                    value={spouseBirthYear}
                    onChange={(e) => setSpouseBirthYear(e.target.value)}
                    className="input-field flex"
                  />
                  <div className="form-label">Spouse's Life Expectancy</div>
                  <DistributionSelector
                    state={{
                      type: spouseLifeExpectancy.type,
                      fixedValue: spouseLifeExpectancy.fixedValue,
                      uniformStart: spouseLifeExpectancy.uniformStart,
                      uniformEnd: spouseLifeExpectancy.uniformEnd,
                      normalMean: spouseLifeExpectancy.normalMean,
                      normalStdDev: spouseLifeExpectancy.normalStdDev,
                      setType: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          type: value,
                        })),
                      setFixedValue: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          fixedValue: value,
                        })),
                      setUniformStart: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          uniformStart: value,
                        })),
                      setUniformEnd: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          uniformEnd: value,
                        })),
                      setNormalMean: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          normalMean: value,
                        })),
                      setNormalStdDev: (value) =>
                        setSpouseLifeExpectancy((prev) => ({
                          ...prev,
                          normalStdDev: value,
                        })),
                    }}
                  />
                </div>
              )}
            </div>

            <div style={{ marginTop: "20px" }}>
              <div className="form-label"> Financial Goal Amount </div>
              <div className="input-row" style={{ display: "flex", justifyContent: "center" }}>
                <input type="number" value={financialGoal} onChange={(e) => setFinancialGoal(e.target.value)} className="input-field" required/>
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <div className="form-label">State of Residence</div>
              <select
                value={selectedState}
                onChange={(e) => {
                  console.log("Selected state changed:", e.target.value);
                  setSelectedState(e.target.value);
                }}
                className="input-field"
              >
                <option value="">Select a state</option>
                {statesList.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginTop: "20px" }}>
              <label htmlFor="yaml-upload" className="form-label">
                Or Upload State Tax YAML File
              </label>
              <input
                type="file"
                id="yaml-upload"
                accept=".yaml,.yml"
                onChange={handleYamlFileUpload}
                className="input-field"
              />
            </div>
          </div>
        )}
        {/* INVESTMENT TYPES SECTION */}
        {activeSection === "investmentTypes" && (
          <CreateInvestmentType
            props={{
              newInvestmentType,
              setNewInvestmentType,
              itIncomeDistribution,
              itReturnDistribution,
              investmentTypes,
              setInvestmentTypes,
            }}
          />
        )}
        {/* INVESTMENTS SECTION */}
        {activeSection === "investments" && (
          <div>
            <div className="section-header">Investment Management</div>

            <div>
              <div className="form-label">Add New Investment</div>
              <div className="input-row" style={{ marginBottom: "10px" }}>
                <select
                  value={newInvestment.investmentType}
                  onChange={(e) =>
                    setNewInvestment({
                      ...newInvestment,
                      investmentType: e.target.value,
                    })
                  }
                  className="input-field flex"
                >
                  <option value="">Select Investment Type</option>
                  {investmentTypes.map((type) => (
                    <option key={type._id} value={type._id}>
                      {type.name}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Value"
                  type="number"
                  value={newInvestment.value}
                  onChange={(e) =>
                    setNewInvestment({
                      ...newInvestment,
                      value: e.target.value,
                    })
                  }
                  className="input-field flex"
                />
                <select
                  value={newInvestment.taxStatus}
                  onChange={(e) =>
                    setNewInvestment({
                      ...newInvestment,
                      taxStatus: e.target.value,
                    })
                  }
                  className="input-field flex"
                >
                  <option>Non Retirement</option>
                  <option>Pre Tax Retirement</option>
                  <option>After Tax Retirement</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleAddInvestment}
                className="button secondary"
              >
                Add Investment
              </button>
            </div>

            <div className="form-group">
              <div className="form-label">Your Investments</div>
              {investments.length === 0 ? (
                <p>No investments added yet.</p>
              ) : (
                <div className="investment-list">
                  {investments.map((investment, index) => (
                    <div
                      key={investment.id || index}
                      className="investment-item"
                    >
                      <div>
                        <strong>
                          {investmentTypes.find(
                            (t) =>
                              String(t._id) ===
                              String(investment.investmentType)
                          )?.name || "Unknown Type"}
                        </strong>
                        <div>
                          ${investment.value} - {investment.taxStatus}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveInvestment(investment.id)}
                        className="button secondary danger no-margin"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            
          </div>
        )}

        {/* EVENTSERIES SECTION */}
        {activeSection === "eventSeries" && (
          <CreateEventSeries
            props={{
              isMarried,
              investments,
              investmentTypes, 
              eventSeries,
              setEventSeries,
              newEventSeries,
              setNewEventSeries,
              startYearDistribution,
              durationDistribution,
              incomeESExpectedChangeDistribution,
              expenseESExpectedChangeDistribution,
              incomeESExpectedChangeFixed,
              setIncomeESExpectedChangeFixed,
              expenseESExpectedChangeFixed,
              setExpenseESExpectedChangeFixed,
              onEventSeriesDeleted: handleEventSeriesDeleted,
            }}
          />
        )}

        {/* STRATEGIES SECTION */}
        {activeSection === "strategies" && (
          <div>
            <div className="section-header">Financial Strategies</div>

            <div>
              <div className="form-label">Spending Strategy</div>
              <p className="help-text">
              </p>

              {discretionaryEvents.length === 0 ? (
                <p className="no-data-message">
                  No discretionary events available. Create some in the Event Series tab.
                </p>
              ) : (
                <>
                  {/* Ensure we have a dropdown for each discretionary event */}
                  {(() => {
                    // Make sure spendingStrategy has the same length as discretionaryEvents
                    if (spendingStrategy.length < discretionaryEvents.length) {
                      // Add empty slots to match the count
                      const newStrategy = [...spendingStrategy];
                      while (newStrategy.length < discretionaryEvents.length) {
                        newStrategy.push("");
                      }
                      // Only update if needed to avoid infinite re-renders
                      if (newStrategy.length !== spendingStrategy.length) {
                        setSpendingStrategy(newStrategy);
                      }
                    }
                    return null;
                  })()}

                  {/* Display one row for each discretionary event */}
                  {Array.from({ length: discretionaryEvents.length }).map(
                    (_, index) => (
                      <div
                        key={`spending-pos-${index}`}
                        style={{ marginBottom: "10px" }}
                      >
                        <label className="form-label">
                          Priority {index + 1}:
                        </label>
                        <select
                          value={spendingStrategy[index] || ""}
                          onChange={(e) => {
                            const newOrder = [...spendingStrategy];
                            const newEventId = e.target.value;
                            const existingIndex = newOrder.findIndex(
                              (id) => id === newEventId
                            );

                            // Handle swapping positions if item exists elsewhere
                            if (
                              existingIndex !== -1 &&
                              existingIndex !== index
                            ) {
                              const currentIdAtTargetIndex = newOrder[index];
                              newOrder[index] = newEventId;
                              newOrder[existingIndex] = currentIdAtTargetIndex;
                            } else {
                              newOrder[index] = newEventId;
                            }

                            setSpendingStrategy(newOrder);
                          }}
                          className="input-field"
                        >
                          <option value="">
                            -- Select Discretionary Expense --
                          </option>
                          {discretionaryEvents.map((event) => (
                            <option key={event._id} value={event._id}>
                              {event.eventSeriesName ||
                                `Expense ${event._id.substring(0, 6)}...`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )
                  )}
                </>
              )}
            </div>

            <div className="form-group">
              <div className="form-label">Withdrawal Strategy</div>
              {investments.length > 0 ? (
                withdrawalStrategy.map((selectedInvId, index) => (
                  <div
                    key={`withdrawal-pos-${index}`}
                    style={{ marginBottom: "10px" }}
                  >
                    <label className="form-label">Priority {index + 1}:</label>
                    <select
                      value={selectedInvId || ""}
                      onChange={(e) => {
                        const newOrder = [...withdrawalStrategy];
                        const newInvId = e.target._id;
                        const existingIndex = newOrder.findIndex(
                          (id) => id === newInvId
                        );
                        if (existingIndex !== -1 && existingIndex !== index) {
                          const currentIdAtTargetIndex = newOrder[index];
                          newOrder[index] = newInvId;
                          newOrder[existingIndex] = currentIdAtTargetIndex;
                        } else {
                          newOrder[index] = newInvId;
                        }
                        setWithdrawalStrategy(newOrder);
                      }}
                      className="input-field"
                    >
                      <option value="">-- Select Investment --</option>
                      {investments.map((invOption) => {
                        const typeName = investmentTypes.find(
                          (t) =>
                            String(t._id) === String(invOption.investmentType)
                        )?.name;
                        return (
                          <option key={invOption._id} value={invOption._id}>
                            {typeName || "Unknown Type"} (${invOption.value} -{" "}
                            {invOption.taxStatus})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ))
              ) : (
                <p>Add investments to set the withdrawal order.</p>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS SECTION */}
        {activeSection === "settings" && (
          <div>
            <div className="section-header">Settings</div>

            <div>
              <div className="form-label">Inflation Assumption</div>
              <DistributionSelector
                state={{
                  type: inflationAssumption.type,
                  fixedValue: inflationAssumption.fixedValue,
                  uniformStart: inflationAssumption.uniformStart,
                  uniformEnd: inflationAssumption.uniformEnd,
                  normalMean: inflationAssumption.normalMean,
                  normalStdDev: inflationAssumption.normalStdDev,
                  setType: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      type: value,
                    })),
                  setFixedValue: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      fixedValue: value,
                    })),
                  setUniformStart: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      uniformStart: value,
                    })),
                  setUniformEnd: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      uniformEnd: value,
                    })),
                  setNormalMean: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      normalMean: value,
                    })),
                  setNormalStdDev: (value) =>
                    setInflationAssumption((prev) => ({
                      ...prev,
                      normalStdDev: value,
                    })),
                }}
              />
            </div>

            <div className="form-group">
              <div className="form-label">Roth Conversion Optimizer</div>
              <div className="vertical-centered">
                <select
                  value={rothEnabled ? "Enabled" : "Disabled"}
                  onChange={(e) => setRothEnabled(e.target.value === "Enabled")}
                  className="input-field"
                >
                  <option>Enabled</option>
                  <option>Disabled</option>
                </select>
              </div>

              {rothEnabled && (
                <div className="input-row margin-top">
                  <div className="input-row margin-top">
                    <input
                      placeholder="Start Age"
                      type="number"
                      value={rothStartAge}
                      onChange={(e) => setRothStartAge(e.target.value)}
                      className="input-field flex"
                    />
                    <input
                      placeholder="End Age"
                      type="number"
                      value={rothEndAge}
                      onChange={(e) => setRothEndAge(e.target.value)}
                      className="input-field flex"
                    />
                  </div>
                </div>
              )}

              {rothEnabled && (
                <div className="form-group margin-top">
                  <div className="form-label">Roth Conversion Strategy</div>
                  <p className="help-text">
                    Order your pre-tax retirement investments for Roth
                    conversion. Investments will be converted in this order,
                    with each investment fully converted before moving to the
                    next.
                  </p>

                  {investments
                    .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
                    .map((_, index) => (
                      <div
                        key={`roth-conversion-pos-${index}`}
                        style={{ marginBottom: "10px" }}
                      >
                        <label className="form-label">
                          Priority {index + 1}:
                        </label>
                        <select
                          value={rothConversionStrategyState[index] || ""}
                          onChange={(e) => {
                            const newOrder = [...rothConversionStrategyState];
                            const newInvId = e.target.value;
                            const existingIndex = newOrder.findIndex(
                              (id) => id === newInvId
                            );

                            if (
                              existingIndex !== -1 &&
                              existingIndex !== index
                            ) {
                              const currentIdAtTargetIndex = newOrder[index];
                              newOrder[index] = newInvId;
                              newOrder[existingIndex] = currentIdAtTargetIndex;
                            } else {
                              newOrder[index] = newInvId;
                            }

                            setRothConversionStrategyState(newOrder);
                          }}
                          className="input-field"
                        >
                          <option value="">
                            -- Select Pre-Tax Investment --
                          </option>
                          {investments
                            .filter(
                              (invOption) =>
                                invOption.taxStatus === "Pre Tax Retirement"
                            )
                            .map((invOption) => {
                              const typeName = investmentTypes.find(
                                (t) =>
                                  String(t._id) ===
                                  String(invOption.investmentType)
                              )?.name;
                              return (
                                <option
                                  key={invOption._id}
                                  value={invOption._id}
                                >
                                  {typeName || "Unknown Type"} ($
                                  {invOption.value})
                                </option>
                              );
                            })}
                        </select>
                      </div>
                    ))}
                </div>
              )}

              <div className="form-group margin-top">
                <div className="form-label">RMD Strategy</div>
                <p className="help-text">
                  Order your pre-tax retirement investments for Required Minimum
                  Distributions. Investments will be distributed in this order
                  when RMDs are required.
                </p>

                {investments
                  .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
                  .map((_, index) => (
                    <div
                      key={`rmd-pos-${index}`}
                      style={{ marginBottom: "10px" }}
                    >
                      <label className="form-label">
                        Priority {index + 1}:
                      </label>
                      <select
                        value={rmdStrategyState[index] || ""}
                        onChange={(e) => {
                          const newOrder = [...rmdStrategyState];
                          const newInvId = e.target.value;
                          const existingIndex = newOrder.findIndex(
                            (id) => id === newInvId
                          );

                          if (existingIndex !== -1 && existingIndex !== index) {
                            const currentIdAtTargetIndex = newOrder[index];
                            newOrder[index] = newInvId;
                            newOrder[existingIndex] = currentIdAtTargetIndex;
                          } else {
                            newOrder[index] = newInvId;
                          }

                          setRmdStrategyState(newOrder);
                        }}
                        className="input-field"
                      >
                        <option value="">
                          -- Select Pre-Tax Investment --
                        </option>
                        {investments
                          .filter(
                            (invOption) =>
                              invOption.taxStatus === "Pre Tax Retirement"
                          )
                          .map((invOption) => {
                            const typeName = investmentTypes.find(
                              (t) =>
                                String(t._id) ===
                                String(invOption.investmentType)
                            )?.name;
                            return (
                              <option key={invOption._id} value={invOption._id}>
                                {typeName || "Unknown Type"} ($
                                {invOption.value})
                              </option>
                            );
                          })}
                      </select>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        <button type="submit" className="button primary submit">
          Create Scenario
        </button>
      </form>
    </div>
  );
}
