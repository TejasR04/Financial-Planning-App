import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import "../stylesheets/Scenario.css";
import { ObjectId } from "bson";

import DistributionSelector, {
  createDistributionState,
  validateDistributionState,
  distributionStateToObject,
  resetDistributionState,
} from "./DistributionSelector";
import CreateEventSeries from "./EventSeries";
import CreateInvestmentType from "./InvestmentType";

import yaml from "js-yaml";
import YAML from "yaml";

export default function UpdateScenario() {
  const navigate = useNavigate();
  const { id } = useParams();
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
  const [userLifeExpectancy, setUserLifeExpectancy] = useState(false);
  const [userLifeExpectancyValue, setUserLifeExpectancyValue] = useState("");
  // const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
  // const [spouseLifeExpectancyValue, setSpouseLifeExpectancyValue] =
  useState("");
  const [fixedInflationAssumption, setFixedInflationAssumption] =
    useState(false);
  const [inflationPercentage, setInflationPercentage] = useState("");
  const [rothEnabled, setRothEnabled] = useState(false);
  const [activeSection, setActiveSection] = useState("basic");
  const [yamlFile, setYamlFile] = useState(null);
  const [yamlError, setYamlError] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [stateTaxData, setStateTaxData] = useState(null);
  const [taxBrackets, setTaxBrackets] = useState(null);
  const [selectedState, setSelectedState] = useState("");
  // const lifeExpectancyDistribution = createDistributionState();
  // const spouseLifeExpectancyDistribution = createDistributionState();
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

  // Investment related state
  const [investmentTypes, setInvestmentTypes] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [newInvestment, setNewInvestment] = useState({
    investmentType: "",
    value: "",
    taxStatus: "Non Tax Retirement",
  });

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
        value: "",
      },
      inflationAdjusted: false,
      userPercent: "",
      isSocialSecurity: false,
    },
    expenseDetails: {
      initialAmount: "",
      expectedChange: {
        type: "fixed",
        value: "",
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
  const startYearDistribution = createDistributionState();
  const durationDistribution = createDistributionState();
  const incomeESExpectedChangeDistribution = createDistributionState();
  const expenseESExpectedChangeDistribution = createDistributionState();
  const [incomeESExpectedChangeFixed, setIncomeESExpectedChangeFixed] =
    useState(true);
  const [expenseESExpectedChangeFixed, setExpenseESExpectedChangeFixed] =
    useState(true);

  // Strategies state
  const [spendingStrategy, setSpendingStrategy] = useState([]);
  const [withdrawalStrategy, setWithdrawalStrategy] = useState("proportional");
  const [discretionaryEvents, setDiscretionaryEvents] = useState([]);

  // RMD Settings
  const [rmdStrategyState, setRmdStrategyState] = useState([]);


  // Roth Settings
  const [rothStartAge, setRothStartAge] = useState("");
  const [rothEndAge, setRothEndAge] = useState("");
  const [rothConversionStrategy, setRothConversionStrategy] = useState([]);

  const [scenarioData, setScenarioData] = useState(null);

  useEffect(() => {
    setWithdrawalStrategy(investments.map((inv) => inv.id));
  }, [investments]);

  useEffect(() => {
    console.log("=== SCENARIO DATA CHANGED ===");
    console.log("Full scenario data:", scenarioData);
    
    if (scenarioData) {
      console.log(
        "Spending strategy from scenario:",
        scenarioData.spendingStrategy
      );

      if (
        scenarioData.spendingStrategy &&
        scenarioData.spendingStrategy.length > 0
      ) {
        console.log("Setting spending strategy from scenario data");
        setSpendingStrategy(scenarioData.spendingStrategy);
      } else {
        console.log("No spending strategy in scenario data");
      }
    }
  }, [scenarioData]);

  // Fetch the scenario data to pre-fill the form
  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8000/test/Scenario/${id}`
        );
        const data = response.data;

        // Store the full scenario data in state
        setScenarioData(data);

        // Pre-fill form fields with existing scenario data
        setName(data.name);
        setBirthYear(data.birthYear.toString());
        setFinancialGoal(data.financialGoal.toString());
        setIsMarried(data.maritalStatus === "married");
        setSelectedState(data.residenceState);

        // Handle spouse data if married
        if (
          data.maritalStatus === "married" &&
          data.spouseBirthYear
        ) {
          setSpouseBirthYear(data.spouseBirthYear.toString());
        }

        if (data.lifeExpectancy) {
          const le = data.lifeExpectancy;
          if (le.type === "fixed") {
            setLifeExpectancy((prev) => ({
              ...prev,
              type: "Fixed Value",
              fixedValue: String(le.value || ""),
            }));
          } else if (le.type === "normal") {
            setLifeExpectancy((prev) => ({
              ...prev,
              type: "Normal Distribution",
              normalMean: String(le.mean || ""),
              normalStdDev: String(le.stdev || ""),
            }));
          } else if (le.type === "uniform") {
            setLifeExpectancy((prev) => ({
              ...prev,
              type: "Uniform Distribution",
              uniformStart: String(le.lower || ""),
              uniformEnd: String(le.upper || ""),
            }));
          }
        }

        if (data.spouseLifeExpectancy) {
          const sle = data.spouseLifeExpectancy;
          if (sle.type === "fixed") {
            setSpouseLifeExpectancy((prev) => ({
              ...prev,
              type: "Fixed Value",
              fixedValue: String(sle.value || ""),
            }));
          } else if (sle.type === "normal") {
            setSpouseLifeExpectancy((prev) => ({
              ...prev,
              type: "Normal Distribution",
              normalMean: String(sle.mean || ""),
              normalStdDev: String(sle.stdev || ""),
            }));
          } else if (sle.type === "uniform") {
            setSpouseLifeExpectancy((prev) => ({
              ...prev,
              type: "Uniform Distribution",
              uniformStart: String(sle.lower || ""),
              uniformEnd: String(sle.upper || ""),
            }));
          }
        }

        // Handle inflation assumption
        if (data.inflationAssumption) {
          setFixedInflationAssumption(true);
          setInflationPercentage(data.inflationAssumption.value.toString());
        }

        // Handle Roth conversion settings
        setRothEnabled(data.rothConversionOpt || false);
        if (data.rothConversionOpt) {
          if (data.rothStartAge) setRothStartAge(data.rothStartAge.toString());
          if (data.rothEndAge) setRothEndAge(data.rothEndAge.toString());
        }

        // Handle Roth conversion strategy
        if (
          data.rothConversionStrategy &&
          data.rothConversionStrategy.length > 0
        ) {
          setRothConversionStrategy(data.rothConversionStrategy);
        } else {
          // Default: Use all pre-tax retirement investments in their current order
          const preTaxInvestments = data.investments
            .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
            .map((inv) => inv.id || inv._id);
          setRothConversionStrategy(preTaxInvestments);
        }

        // Handle RMD strategy
        if (data.rmdStrategy && data.rmdStrategy.length > 0) {
          setRmdStrategyState(data.rmdStrategy);
        } else {
          // Default: Use all pre-tax retirement investments in their current order
          const preTaxInvestments = data.investments
            .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
            .map((inv) => inv.id || inv._id);
          setRmdStrategyState(preTaxInvestments);
        }

        // Handle investments
        if (data.investments && data.investments.length > 0) {
          const formattedInvestments = data.investments.map((inv) => ({
            id: inv.id,
            investmentType:
              typeof inv.investmentType === "object" &&
              inv.investmentType !== null
                ? inv.investmentType._id
                : inv.investmentType,
            value: inv.value ? inv.value.toString() : "0",
            taxStatus: inv.taxStatus,
            originalTypeName: inv.investmentType?.name || null,
          }));
          setInvestments(formattedInvestments);
        }

        // Use the investment types directly from the scenario
        if (data.investmentTypes && data.investmentTypes.length > 0) {
          console.log(
            "Setting investment types from scenario:",
            data.investmentTypes
          );
          setInvestmentTypes(data.investmentTypes);
        }

        // Fetch the complete event series data if IDs exist
        if (data.eventSeries && data.eventSeries.length > 0) {
          try {
            // Log more details about event series for debugging
            console.log(
              "Raw event series from scenario:",
              data.eventSeries
            );

            // Since the raw event series data already contains full objects, use it directly
            const rawEventSeries = Array.isArray(data.eventSeries)
              ? data.eventSeries
              : [data.eventSeries];

            // Format the data with consistent id property for UI components
            const formattedEventSeries = rawEventSeries.map((series) => ({
              ...series,
              id: series._id || series.id, // Ensure id property exists for the UI component
            }));

            console.log(
              "Formatted event series for display:",
              formattedEventSeries
            );

            setEventSeries(formattedEventSeries);
          } catch (error) {
            console.error("Error processing event series:", error);
          }
        }
      } catch (error) {
        console.error("Error fetching scenario:", error);
        alert("Failed to load scenario data. Please try again.");
      }
    };

    fetchScenario();
  }, [id]);

  // Get investment types
  useEffect(() => {
    const fetchInvestmentTypes = async () => {
      try {
        const response = await axios.get(
          "http://localhost:8000/test/InvestmentType"
        );
        setInvestmentTypes(response.data);
        if (response.data.length > 0) {
          setNewInvestment((prev) => ({
            ...prev,
            investmentType: response.data[0]._id,
          }));
        }
      } catch (error) {
        console.error("Error fetching investment types:", error);
      }
    };

    fetchInvestmentTypes();
  }, []);

  useEffect(() => {
    if (investments.length > 0 && investmentTypes.length > 0) {
      console.log(
        "Available investment types:",
        investmentTypes.map((t) => ({ id: String(t._id), name: t.name }))
      );
      console.log(
        "Investment types being looked up:",
        investments.map((inv) => String(inv.investmentType))
      );
    }
  }, [investments, investmentTypes]);

  // Handle YAML file upload
  const handleYamlFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setYamlFile(file);
      console.log("File uploaded successfully:", file);
      parseYamlFile(file);
    }
  };

  const handleExportYaml = async () => {
    if (!id) {
      alert("Scenario ID is not available.");
      return;
    }
    try {
      console.log("Exporting scenario with ID:", id);
      const response = await axios.get(
        `http://localhost:8000/api/scenario/${id}/export`,
        { responseType: "blob" }
      );
      // Download the YAML file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${name || "scenario"}.yaml`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert(
        "Failed to export scenario: " + error.response?.data?.error ||
          error.message
      );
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
  }, [selectedState]);

  const parseYamlFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const yamlContent = yaml.load(e.target.result);
        console.log("Parsed YAML:", yamlContent);

        // Check if the YAML is an array
        if (!Array.isArray(yamlContent)) {
          alert("Invalid YAML file format. Please upload a valid YAML file.");
          console.log(
            "Invalid YAML file format. Please upload a valid YAML file."
          );
          setYamlError(
            "Invalid YAML file format. Please upload a valid YAML file."
          );
          return;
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
              console.log(
                `Checking bracket ${bracketType} at index ${j}:`,
                bracket
              );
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

  // Handle adding a new investment
  const handleAddInvestment = () => {
    if (!newInvestment.investmentType || !newInvestment.value) {
      alert("Please fill in all investment fields");
      return;
    }

    setInvestments([...investments, { ...newInvestment, id: Date.now() }]);
    setNewInvestment({
      investmentType: investmentTypes.length > 0 ? investmentTypes[0]._id : "",
      value: "",
      taxStatus: "Non Tax Retirement",
    });
  };

  // Handle removing an investment
  const handleRemoveInvestment = (id) => {
    setInvestments(investments.filter((investment) => investment.id !== id));
  };

  const updateScenarioWithEventSeries = async (scenarioId) => {
    try {
      console.log("=== EVENT SERIES UPDATE DEBUG ===");

      // Filter valid event series
      const localEventSeriesObjects = eventSeries.filter(
        (series) => series && series._id
      );

      console.log(
        "Local event series to save:",
        localEventSeriesObjects.map((es) => ({ id: es._id, name: es.name }))
      );


      // First fetch the current state of the scenario
      const currentScenario = await axios.get(
        `http://localhost:8000/test/Scenario/${scenarioId}`
      );

      console.log(
        "Current server eventSeries count:",
        currentScenario.data.eventSeries?.length || 0
      );

      // Create a complete update object with ALL fields from current scenario
      const completeUpdate = {
        ...currentScenario.data,
        // But replace the eventSeries with our filtered local state
        eventSeries: localEventSeriesObjects,
      };

      // Update with the complete object
      const result = await axios.put(
        `http://localhost:8000/test/Scenario/${scenarioId}`,
        completeUpdate
      );

      console.log("Update response:", result.data);
      console.log(
        "Updated event series count:",
        result.data.eventSeries.length
      );
      console.log("=== END EVENT SERIES UPDATE ===");
    } catch (error) {
      console.error("=== EVENT SERIES UPDATE ERROR ===");
      console.error("Error updating event series:", error);

      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Response data:", error.response.data);
      }

      alert("Failed to update event series. Other scenario data was saved.");
      console.error("=== END ERROR ===");
    }
  };

  // Handle form submission for updating the scenario
  const handleSubmit = async (e) => {
    e.preventDefault();

    const currentYear = new Date().getFullYear();

    if (!name || !/^[a-zA-Z\s'-]+$/.test(name)) {
      alert(
        "Please enter a valid name (letters, spaces, hyphens and apostrophes only)"
      );
      return;
    }

    // Financial goal validation
    if (parseInt(financialGoal) < 0) {
      alert("Financial goal cannot be less than 0");
      return;
    }

    // Birth year validation
    if (parseInt(birthYear) < 1900 || parseInt(birthYear) > currentYear) {
      alert("Invalid birth year");
      return;
    }

    // Spouse validation (if married)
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
      }
    }

    // YAML validation
    if (yamlError) {
      alert(
        "Please select a state or upload a correctly formatted state tax YAML file; otherwise the financial projections will ignore state income tax."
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

    // Validate Roth conversion strategy has no empty selections if enabled
    if (rothEnabled) {
      const hasEmptySelections = rothConversionStrategy.some((id) => !id);
      if (hasEmptySelections) {
        alert(
          "Please complete your Roth Conversion Strategy with no empty selections."
        );
        return;
      }
    }

    // Validate RMD strategy has no empty selections
    const hasEmptyRMDSelections = rmdStrategyState.some((id) => !id);
    if (hasEmptyRMDSelections) {
      alert("Please complete your RMD Strategy with no empty selections.");
      return;
    }

    // Before creating scenarioData
    console.log("=== PREPARING TO SUBMIT FORM ===");
    console.log(
      "Current discretionary events:",
      discretionaryEvents.map((e) => ({ id: e._id, name: e.eventSeriesName }))
    );
    console.log("Current spending strategy:", spendingStrategy);

    // Ensure spending strategy only includes valid discretionary expense event series
    const validSpendingStrategy = spendingStrategy.filter((id) => {
      const isValid = discretionaryEvents.some((event) => event._id === id);
      if (!isValid) {
        console.log(`Warning: Spending strategy contains invalid ID: ${id}`);
      }
      return isValid;
    });

    console.log("Validated spending strategy:", validSpendingStrategy);

    try {
      const embeddedInvestmentsData = investments.map((inv) => ({
        id: inv.id,
        investmentType: inv.investmentType,
        value: parseFloat(inv.value) || 0,
        taxStatus: inv.taxStatus,
      }));
      // Step 2: Update the Scenario with just the investment IDs
      const scenarioData = {
        name,
        maritalStatus: isMarried ? "married" : "single",
        birthYear: parseInt(birthYear),
        financialGoal: parseInt(financialGoal),
        residenceState: selectedState,
        investments: embeddedInvestmentsData,
        investmentTypes: investmentTypes,
        spendingStrategy: validSpendingStrategy, // Use the validated spending strategy
        withdrawalStrategy: withdrawalStrategy,
        rothConversionOpt: rothEnabled,
        rothStartAge: rothEnabled ? parseInt(rothStartAge) || 0 : undefined,
        rothEndAge: rothEnabled ? parseInt(rothEndAge) || 0 : undefined,
        rothConversionStrategy: rothEnabled
          ? rothConversionStrategy.filter((id) => id)
          : [], // Filter out empty selections
        rmdStrategy: rmdStrategyState.filter((id) => id), // Filter out empty selections
      };

      if (lifeExpectancy.type === "Fixed Value") {
        scenarioData.lifeExpectancy = {
          type: "fixed",
          value: parseFloat(lifeExpectancy.fixedValue) || 0,
        };
      } else if (lifeExpectancy.type === "Normal Distribution") {
        scenarioData.lifeExpectancy = {
          type: "normal",
          mean: parseFloat(lifeExpectancy.normalMean) || 0,
          stdev: parseFloat(lifeExpectancy.normalStdDev) || 0,
        };
      } else if (lifeExpectancy.type === "Uniform Distribution") {
        scenarioData.lifeExpectancy = {
          type: "uniform",
          lower: parseFloat(lifeExpectancy.uniformStart) || 0,
          upper: parseFloat(lifeExpectancy.uniformEnd) || 0,
        };
      }

      if (isMarried) {
        scenarioData.spouseBirthYear = parseInt(spouseBirthYear);
        if (spouseLifeExpectancy.type === "Fixed Value") {
          scenarioData.spouseLifeExpectancy = {
            type: "fixed",
            value: parseFloat(spouseLifeExpectancy.fixedValue) || 0,
          };
        } else if (spouseLifeExpectancy.type === "Normal Distribution") {
          scenarioData.spouseLifeExpectancy = {
            type: "normal",
            mean: parseFloat(spouseLifeExpectancy.normalMean) || 0,
            stdev: parseFloat(spouseLifeExpectancy.normalStdDev) || 0,
          };
        } else if (spouseLifeExpectancy.type === "Uniform Distribution") {
          scenarioData.spouseLifeExpectancy = {
            type: "uniform",
            lower: parseFloat(spouseLifeExpectancy.uniformStart),
            upper: parseFloat(spouseLifeExpectancy.uniformEnd),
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

      console.log("Final scenario data being sent:", {
        ...scenarioData,
        spendingStrategy: scenarioData.spendingStrategy,
      });

      console.log(
        "Sending scenario data with event series:",
        scenarioData.eventSeries
      );

      console.log("Investment types being sent to server:", investmentTypes);

      console.log(
        "Submitting Roth conversion strategy:",
        rothConversionStrategy
      );
      console.log("Submitting RMD strategy:", rmdStrategyState);

      // Use PUT to update the scenario
      const response = await axios.put(
        `http://localhost:8000/test/Scenario/${id}`,
        scenarioData
      );

      // After successful update, add event series separately if there are any
      if (eventSeries.length > 0) {
        await updateScenarioWithEventSeries(id);
      }

      console.log("Scenario updated successfully:", response.data);
      navigate("/scenariodashboard");
    } catch (error) {
      console.error("Error updating scenario:", error);
      // Show more detailed error information
      if (error.response && error.response.data) {
        console.error("Server error details:", error.response.data);
        alert(
          `Failed to update scenario: ${
            error.response.data.message || error.message
          }`
        );
      } else {
        alert("Failed to update scenario. Please try again.");
      }
    }
  };

  // Switch between sections
  const changeSection = (section) => {
    setActiveSection(section);
  };

  // Fetch discretionary events
  useEffect(() => {
    const getDiscretionaryExpenses = async () => {
      try {
        console.log("=== FETCHING DISCRETIONARY EXPENSES ===");
        
        // Get scenario data if we don't already have it
        if (!scenarioData && id) {
          const scenarioResponse = await axios.get(
            `http://localhost:8000/test/Scenario/${id}`
          );
          setScenarioData(scenarioResponse.data);
        }
        
        // Extract event series directly from scenario data
        const allEventSeries = scenarioData?.eventSeries || [];
        console.log("Event series from scenario:", allEventSeries);
        
        // Filter for expense event series with isDiscretionary flag
        const discretionaryEvents = allEventSeries.filter(
          (event) =>
            event.type === "ExpenseEventSeries" &&
            event.specifications?.isDiscretionary === true
        );
        
        console.log("Filtered discretionary events:", discretionaryEvents);
        
        // Create enriched events with names
        const enrichedEvents = discretionaryEvents.map((event) => ({
          ...event,
          _id: event._id,
          eventSeriesName: event.name || "(Unnamed Event Series)",
          eventSeriesId: event._id,
        }));
        
        console.log("Enriched discretionary events:", enrichedEvents);
        setDiscretionaryEvents(enrichedEvents);

        // KEY CHANGE: Always create a new strategy with all event IDs
        // This ensures all eligible events are automatically selected
        if (enrichedEvents.length > 0) {
          if (
            scenarioData?.spendingStrategy &&
            scenarioData.spendingStrategy.length > 0
          ) {
            // Use existing strategy from scenario
            console.log(
              "Using spending strategy from scenario:",
              scenarioData.spendingStrategy
            );
            
            // If existing strategy doesn't have all events, add missing ones
            const existingIds = new Set(scenarioData.spendingStrategy);
            const allEventIds = enrichedEvents.map((event) => event._id);
            const missingIds = allEventIds.filter((id) => !existingIds.has(id));

            if (missingIds.length > 0) {
              console.log(
                "Adding missing discretionary events to strategy:",
                missingIds
              );
              setSpendingStrategy([
                ...scenarioData.spendingStrategy,
                ...missingIds,
              ]);
            } else {
              setSpendingStrategy(scenarioData.spendingStrategy);
            }
          } else {
            // Create new strategy with all discretionary events
            console.log(
              "Creating new spending strategy with all discretionary events"
            );
            setSpendingStrategy(enrichedEvents.map((event) => event._id));
          }
        }
        
        console.log("=== DISCRETIONARY EXPENSES FETCH COMPLETE ===");
      } catch (error) {
        console.error("Error fetching event series:", error);
      }
    };
    
    if (scenarioData) {
      getDiscretionaryExpenses();
    }
  }, [scenarioData, id]);

  // Add this useEffect to watch for changes in eventSeries
  useEffect(() => {
    // Only run this effect if we have event series and the active section is strategies
    if (eventSeries.length > 0) {
      console.log(
        "=== EVENT SERIES CHANGED, UPDATING DISCRETIONARY EVENTS ==="
      );
      // Filter for expense event series with isDiscretionary flag
      const discretionaryEvents = eventSeries.filter(
        (event) =>
          event.type === "ExpenseEventSeries" &&
          event.specifications?.isDiscretionary === true
      );
      
      console.log("Updated discretionary events:", discretionaryEvents);
      
      // Create enriched events with names
      const enrichedEvents = discretionaryEvents.map((event) => ({
        ...event,
        _id: event._id,
        eventSeriesName: event.name || "(Unnamed Event Series)",
        eventSeriesId: event._id,
      }));
      
      // Update discretionary events
      setDiscretionaryEvents(enrichedEvents);
      
      // Find any new event IDs that aren't in the spending strategy yet
      if (enrichedEvents.length > 0) {
        const existingIds = new Set(spendingStrategy);
        const allEventIds = enrichedEvents.map((event) => event._id);
        const missingIds = allEventIds.filter((id) => !existingIds.has(id));
        // If we found new discretionary events, add them to spending strategy
        if (missingIds.length > 0) {
          console.log("Adding new discretionary events to strategy:", missingIds);
          setSpendingStrategy([...spendingStrategy, ...missingIds]);
        }
      }
    }
  }, [eventSeries]); // Only dependency is eventSeries to avoid loops

  // Add this useEffect to synchronize strategy arrays with pre-tax investments
  useEffect(() => {
    // Only run if we have loaded investments
    if (investments.length > 0) {
      // Get all pre-tax retirement investments
      const preTaxInvestments = investments
        .filter((inv) => inv.taxStatus === "Pre Tax Retirement")
        .map((inv) => inv.id);

      // If we have pre-tax investments
      if (preTaxInvestments.length > 0) {
        // Ensure Roth conversion strategy has correct length
        if (rothConversionStrategy.length !== preTaxInvestments.length) {
          // Create a new array with all IDs from both sources
          const allIds = new Set([
            ...rothConversionStrategy,
            ...preTaxInvestments,
          ]);
          // Take only as many as we need, prioritizing existing order
          const newStrategy = [...allIds].slice(0, preTaxInvestments.length);
          // If new strategy is different, update it
          if (
            JSON.stringify(newStrategy) !==
            JSON.stringify(rothConversionStrategy)
          ) {
            setRothConversionStrategy(newStrategy);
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
  }, [investments, rothConversionStrategy, rmdStrategyState]);

  const handleEventSeriesDeleted = async (deletedId) => {
    console.log(
      "Event series deleted, removing from spending strategy:",
      deletedId
    );

    try {
      // 1. Remove from local state immediately
      setSpendingStrategy((currentStrategy) =>
        currentStrategy.filter((id) => id !== deletedId)
      );

      setDiscretionaryEvents((currentEvents) =>
        currentEvents.filter((event) => event._id !== deletedId)
      );

      // Keep an updated copy of eventSeries without the deleted item
      const updatedEventSeries = eventSeries.filter(
        (event) => event._id !== deletedId
      );

      setEventSeries(updatedEventSeries);

      // 2. Get the current server state of the scenario
      const currentScenario = await axios.get(
        `http://localhost:8000/test/Scenario/${id}`
      );

      // 3. Update BOTH scenario.eventSeries AND scenario.spendingStrategy
      const updatedScenario = {
        ...currentScenario.data,
        eventSeries: updatedEventSeries,
        spendingStrategy: currentScenario.data.spendingStrategy.filter(
          (id) => id !== deletedId
        ),
      };

      // 4. Send a COMPLETE update to ensure consistency
      await axios.put(
        `http://localhost:8000/test/Scenario/${id}`,
        updatedScenario
      );

      console.log(
        "Successfully removed event series from database and spending strategy"
      );
    } catch (error) {
      console.error("Error in handleEventSeriesDeleted:", error);
    }
  };
  return (
    <div className="form-container">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
        }}
      >
        <h2>Update Scenario</h2>
        <button
          type="button"
          onClick={handleExportYaml} // Call the function without arguments
          className="button secondary"
          style={{ marginLeft: "auto" }} // Push button to the right
        >
          Export as YAML
        </button>
      </div>
      {warningMessage && (
        <div className="warning-message">{warningMessage}</div>
      )}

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
            <div>
              <input
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                required
              />
              <input
                placeholder="Year of Birth"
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
              <div
                className="input-row"
                style={{ display: "flex", justifyContent: "center" }}
              >
                <input
                  type="number"
                  placeholder="Amount"
                  value={financialGoal}
                  onChange={(e) => setFinancialGoal(e.target.value)}
                  className="input-field"
                  required
                />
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
                  <option>Non Tax Retirement</option>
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
                          {(() => {
                            // Try to find in loaded investment types first
                            const typeId =
                              investment.investmentType?._id ||
                              investment.investmentType;
                            const matchingType = investmentTypes.find(
                              (type) => String(type._id) === String(typeId)
                            );

                            // If type not found in state but we have its original name from the scenario data
                            if (!matchingType && investment.originalTypeName) {
                              return investment.originalTypeName;
                            }

                            return matchingType?.name || "Unknown Type";
                          })()}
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
                  No discretionary events available. Create some in the Event
                  Series tab.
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
                            <option
                              key={event._id}
                              value={event._id}
                            >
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
                          <option key={invOption.id} value={invOption.id}>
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
                          value={rothConversionStrategy[index] || ""}
                          onChange={(e) => {
                            const newOrder = [...rothConversionStrategy];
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

                            setRothConversionStrategy(newOrder);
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
                                <option key={invOption.id} value={invOption.id}>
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
                              <option key={invOption.id} value={invOption.id}>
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
          Update Scenario
        </button>
      </form>
    </div>
  );
}
