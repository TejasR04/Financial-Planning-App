import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import "../stylesheets/Scenario.css";

import DistributionSelector, {
  createDistributionState,
} from "./DistributionSelector";
import CreateEventSeries from "./EventSeries";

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
  const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
  const [spouseLifeExpectancyValue, setSpouseLifeExpectancyValue] =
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

  // Investment related state
  const [investmentTypes, setInvestmentTypes] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [newInvestment, setNewInvestment] = useState({
    investmentType: "",
    value: "",
    taxStatus: "Non Tax Retirement",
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
        type: "percentage", // or 'fixed'
        value: "",
      },
      inflationAdjusted: false,
      userPercent: "",
      isSocialSecurity: false,
    },
    expenseDetails: {
      initialAmount: "",
      expectedChange: {
        type: "percentage", // or 'fixed'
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

  // Strategies state
  const [spendingStrategy, setSpendingStrategy] = useState("fixed");
  const [spendingAmount, setSpendingAmount] = useState("");
  const [spendingPercentage, setSpendingPercentage] = useState("");
  const [spendingFloor, setSpendingFloor] = useState("");
  const [spendingCeiling, setSpendingCeiling] = useState("");
  const [withdrawalStrategy, setWithdrawalStrategy] = useState("proportional");
  const [discretionaryEvents, setDiscretionaryEvents] = useState([]);

  // RMD Settings
  const [rmdsEnabled, setRmdsEnabled] = useState(true);
  const [rmdsStartAge, setRmdsStartAge] = useState("73");

  // Roth Settings
  const [rothMaxConversion, setRothMaxConversion] = useState("");
  const [rothTaxBracket, setRothTaxBracket] = useState("22%");
  const [rothStartAge, setRothStartAge] = useState("");
  const [rothEndAge, setRothEndAge] = useState("");

  // Fetch the scenario data to pre-fill the form
  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const response = await axios.get(
          `http://localhost:8000/test/Scenario/${id}`
        );
        const scenarioData = response.data;

        // Pre-fill form fields with existing scenario data
        setName(scenarioData.name);
        setBirthYear(scenarioData.birthYear.toString());
        setFinancialGoal(scenarioData.financialGoal.toString());
        setIsMarried(scenarioData.maritalStatus === "married");
        setSelectedState(scenarioData.residenceState);

        // Handle spouse data if married
        if (
          scenarioData.maritalStatus === "married" &&
          scenarioData.spouseBirthYear
        ) {
          setSpouseBirthYear(scenarioData.spouseBirthYear.toString());
        }

        // Handle life expectancy
        if (scenarioData.lifeExpectancy) {
          setUserLifeExpectancy(true);
          setUserLifeExpectancyValue(
            scenarioData.lifeExpectancy.value.toString()
          );
        }

        // Handle spouse life expectancy
        if (scenarioData.spouseLifeExpectancy) {
          setSpouseLifeExpectancy(true);
          setSpouseLifeExpectancyValue(
            scenarioData.spouseLifeExpectancy.value.toString()
          );
        }

        // Handle inflation assumption
        if (scenarioData.inflationAssumption) {
          setFixedInflationAssumption(true);
          setInflationPercentage(
            scenarioData.inflationAssumption.value.toString()
          );
        }

        // Handle Roth conversion settings
        setRothEnabled(scenarioData.rothConversionOpt || false);
        if (scenarioData.rothConversionOpt) {
          if (scenarioData.rothMaxConversion)
            setRothMaxConversion(scenarioData.rothMaxConversion.toString());
          if (scenarioData.rothTaxBracket)
            setRothTaxBracket(scenarioData.rothTaxBracket);
          if (scenarioData.rothStartAge)
            setRothStartAge(scenarioData.rothStartAge.toString());
          if (scenarioData.rothEndAge)
            setRothEndAge(scenarioData.rothEndAge.toString());
        }

        // Handle investments
        if (scenarioData.investments && scenarioData.investments.length > 0) {
          const formattedInvestments = scenarioData.investments.map(
            (inv, index) => ({
              id: Date.now() + index, // Generate unique ids
              investmentType: inv.investmentType,
              value: inv.value.toString(),
              taxStatus: inv.taxStatus,
            })
          );
          setInvestments(formattedInvestments);
        }

        // Handle event series
        if (scenarioData.eventSeries && scenarioData.eventSeries.length > 0) {
          setEventSeries(scenarioData.eventSeries);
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

  // Handle YAML file upload
  const handleYamlFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setYamlFile(file);
      console.log("File uploaded successfully:", file);
      parseYamlFile(file);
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

        // YAML validation code (same as in Scenario.js)
        // ...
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


    try {
      const scenarioData = {
        name,
        maritalStatus: isMarried ? "married" : "single",
        birthYear: parseInt(birthYear),
        financialGoal: parseInt(financialGoal),
        residenceState: selectedState,
        investments: investments.map((inv) => ({
          investmentType: inv.investmentType,
          value: parseFloat(inv.value),
          taxStatus: inv.taxStatus,
        })),
        eventSeries: eventSeries.map((series) => series._id),
        rothConversionOpt: rothEnabled,
        rothMaxConversion: rothEnabled
          ? parseFloat(rothMaxConversion) || 0
          : undefined,
        rothTaxBracket: rothEnabled ? rothTaxBracket : undefined,
        rothStartAge: rothEnabled ? parseInt(rothStartAge) || 0 : undefined,
        rothEndAge: rothEnabled ? parseInt(rothEndAge) || 0 : undefined,
      };

      if (userLifeExpectancy && userLifeExpectancyValue) {
        scenarioData.lifeExpectancy = {
          type: "fixed",
          value: parseInt(userLifeExpectancyValue),
        };
      }

      if (isMarried) {
        scenarioData.spouseBirthYear = parseInt(spouseBirthYear);
        if (spouseLifeExpectancy && spouseLifeExpectancyValue) {
          scenarioData.spouseLifeExpectancy = {
            type: "fixed",
            value: parseInt(spouseLifeExpectancyValue),
          };
        }
      }

      if (fixedInflationAssumption && inflationPercentage) {
        scenarioData.inflationAssumption = {
          type: "fixed",
          value: parseFloat(inflationPercentage) || 0,
        };
      }

      console.log("Sending updated scenario data:", scenarioData);

      // Use PUT to update the scenario
      const response = await axios.put(
        `http://localhost:8000/test/Scenario/${id}`,
        scenarioData
      );

      console.log("Scenario updated successfully:", response.data);
      navigate("/scenariodashboard");
    } catch (error) {
      console.error("Error updating scenario:", error);
      alert("Failed to update scenario. Please try again.");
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
        const response = await axios.get("/test/InvestEventSeries");
        const discretionaryEvents = response.data.filter(
          (event) => event.isDiscretionary === true
        );
        console.log("Discretionary Events: ", discretionaryEvents);
        setDiscretionaryEvents(discretionaryEvents);
      } catch (error) {
        console.error("Error fetching InvestEventSeries:", error);
      }
    };
    getDiscretionaryExpenses();
  }, []);

  return (
    <div className="form-container">
      <h2>Update Scenario</h2>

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
              <div className="input-row">
                <select
                  value={
                    userLifeExpectancy ? "Fixed Value" : "Uniform Distribution"
                  }
                  onChange={(e) =>
                    setUserLifeExpectancy(e.target.value === "Fixed Value")
                  }
                  className="input-field"
                >
                  <option>Uniform Distribution</option>
                  <option>Normal Distribution</option>
                  <option>Fixed Value</option>
                </select>

                {userLifeExpectancy && (
                  <>
                    <label> Age </label>
                    <input
                      value={userLifeExpectancyValue}
                      onChange={(e) =>
                        setUserLifeExpectancyValue(e.target.value)
                      }
                      className="input-field"
                    />
                  </>
                )}
              </div>
            </div>

            <div style={{ marginTop: "20px" }}>
              <div className="form-label">Marital Status</div>
              <div className="vertical-centered">
                <select
                  value={isMarried ? "Married" : "Single"}
                  onChange={(e) => {
                    setIsMarried(e.target.value === "Married");
                  }}
                  className="input-field"
                >
                  <option>Single</option>
                  <option>Married</option>
                </select>
                {isMarried && (
                  <div
                    className="input-row"
                    style={{ marginTop: "8px", flex: 1 }}
                  >
                    <input
                      placeholder="Spouse's Year of Birth"
                      value={spouseBirthYear}
                      onChange={(e) => setSpouseBirthYear(e.target.value)}
                      className="input-field flex"
                    />
                    <select
                      value={
                        spouseLifeExpectancy
                          ? "Fixed Value"
                          : "Uniform Distribution"
                      }
                      onChange={(e) =>
                        setSpouseLifeExpectancy(
                          e.target.value === "Fixed Value"
                        )
                      }
                      className="input-field flex"
                    >
                      <option>Uniform Distribution</option>
                      <option>Normal Distribution</option>
                      <option>Fixed Value</option>
                    </select>
                    {spouseLifeExpectancy && (
                      <input
                        placeholder="Spouse Life Expectancy"
                        value={spouseLifeExpectancyValue}
                        onChange={(e) =>
                          setSpouseLifeExpectancyValue(e.target.value)
                        }
                        className="input-field flex"
                      />
                    )}
                  </div>
                )}
              </div>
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
                          {investmentTypes.find(
                            (t) => t._id === investment.investmentType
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

            <div className="form-group">
              <button
                type="button"
                onClick={() => window.open("/investmenttype", "_blank")}
                className="button secondary"
              >
                Create New Investment Type
              </button>
            </div>
          </div>
        )}

        {/* EVENTSERIES SECTION */}
        {activeSection === "eventSeries" && (
          <CreateEventSeries
            props={{
              isMarried,
              investments,
              eventSeries,
              setEventSeries,
              newEventSeries,
              setNewEventSeries,
            }}
          />
        )}

        {/* STRATEGIES SECTION */}
        {activeSection === "strategies" && (
          <div>
            <div className="section-header">Financial Strategies</div>

            <div>
              <div className="form-label">Spending Strategy</div>
              <select>
                {discretionaryEvents.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name}
                  </option>
                ))}
              </select>

              <select
                value={spendingStrategy}
                onChange={(e) => setSpendingStrategy(e.target.value)}
                className="input-field"
              >
                <option value="fixed">Fixed Amount</option>
                <option value="percentage">Percentage of Portfolio</option>
                <option value="dynamic">Dynamic (Floor & Ceiling)</option>
              </select>

              {spendingStrategy === "fixed" && (
                <div className="input-row margin-top">
                  <input
                    placeholder="Annual Spending Amount"
                    type="number"
                    value={spendingAmount}
                    onChange={(e) => setSpendingAmount(e.target.value)}
                    className="input-field"
                  />
                </div>
              )}

              {spendingStrategy === "percentage" && (
                <div className="input-row margin-top">
                  <input
                    placeholder="Portfolio Percentage (%)"
                    type="number"
                    value={spendingPercentage}
                    onChange={(e) => setSpendingPercentage(e.target.value)}
                    className="input-field"
                  />
                </div>
              )}

              {spendingStrategy === "dynamic" && (
                <div className="input-row margin-top">
                  <input
                    placeholder="Minimum Annual Spending"
                    type="number"
                    value={spendingFloor}
                    onChange={(e) => setSpendingFloor(e.target.value)}
                    className="input-field flex"
                  />
                  <input
                    placeholder="Maximum Annual Spending"
                    type="number"
                    value={spendingCeiling}
                    onChange={(e) => setSpendingCeiling(e.target.value)}
                    className="input-field flex"
                  />
                </div>
              )}
            </div>

            <div className="form-group">
              <div className="form-label">Withdrawal Strategy</div>
              <select
                value={withdrawalStrategy}
                onChange={(e) => setWithdrawalStrategy(e.target.value)}
                className="input-field"
              >
                <option value="proportional">Proportional</option>
                <option value="taxable-first">Taxable Accounts First</option>
                <option value="tax-efficient">Tax-Efficient (Smart)</option>
              </select>
            </div>
          </div>
        )}

        {/* SETTINGS SECTION */}
        {activeSection === "settings" && (
          <div>
            <div className="section-header">Settings</div>

            <div>
              <div className="form-label">Inflation Assumption</div>
              <div className="vertical-centered">
                <select
                  value={
                    fixedInflationAssumption
                      ? "Fixed Percentage"
                      : "Uniform Distribution"
                  }
                  onChange={(e) =>
                    setFixedInflationAssumption(
                      e.target.value === "Fixed Percentage"
                    )
                  }
                  className="input-field"
                >
                  <option>Uniform Distribution</option>
                  <option>Normal Distribution</option>
                  <option>Fixed Percentage</option>
                </select>
                {fixedInflationAssumption && (
                  <input
                    placeholder="Percentage"
                    value={inflationPercentage}
                    onChange={(e) => setInflationPercentage(e.target.value)}
                    className="input-field flex"
                  />
                )}
              </div>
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
                  <input
                    placeholder="Maximum Annual Conversion"
                    type="number"
                    value={rothMaxConversion}
                    onChange={(e) => setRothMaxConversion(e.target.value)}
                    className="input-field"
                  />
                  <div className="input-row margin-top">
                    <select
                      value={rothTaxBracket}
                      onChange={(e) => setRothTaxBracket(e.target.value)}
                      className="input-field flex"
                    >
                      <option value="10%">10% Tax Bracket</option>
                      <option value="12%">12% Tax Bracket</option>
                      <option value="22%">22% Tax Bracket</option>
                      <option value="24%">24% Tax Bracket</option>
                      <option value="32%">32% Tax Bracket</option>
                      <option value="35%">35% Tax Bracket</option>
                      <option value="37%">37% Tax Bracket</option>
                    </select>
                  </div>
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
