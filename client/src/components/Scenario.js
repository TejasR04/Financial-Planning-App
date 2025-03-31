import React, {useState, useEffect} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import '../stylesheets/Scenario.css';

import DistributionSelector, {createDistributionState} from './DistributionSelector';

import yaml from 'js-yaml';  
import YAML from 'yaml';


export default function CreateScenario() {
    const navigate = useNavigate();
    const statesList = [
        'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
        'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
        'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
        'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
        'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
    ];
    
    
    // Basic state
    const [name, setName] = useState("");
    const [birthYear, setBirthYear] = useState("");
    const [financialGoal, setFinancialGoal] = useState("");
    const [spouseBirthYear, setSpouseBirthYear] = useState("");
    const [isMarried, setIsMarried] = useState(false);
    const [userLifeExpectancy, setUserLifeExpectancy] = useState(false);
    const [userLifeExpectancyValue, setUserLifeExpectancyValue] = useState('');
    const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
    const [spouseLifeExpectancyValue, setSpouseLifeExpectancyValue] = useState('');
    const [fixedInflationAssumption, setFixedInflationAssumption] = useState(false);
    const [inflationPercentage, setInflationPercentage] = useState('');
    const [rothEnabled, setRothEnabled] = useState(false);
    const [activeSection, setActiveSection] = useState('basic');
    const [yamlFile, setYamlFile] = useState(null);
    const [yamlError, setYamlError] = useState("");
    const [warningMessage, setWarningMessage] = useState("");
    const [stateTaxData, setStateTaxData] = useState(null);
    const [taxBrackets, setTaxBrackets] = useState(null);
    const [selectedState, setSelectedState] = useState("");

    
// Handle YAML file upload
const handleYamlFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
        setYamlFile(file);
        console.log('File uploaded successfully:', file);
        parseYamlFile(file);
    }
};

const findStringInYaml = async (searchString) => {
    try {
      const response = await fetch('/stateTaxBrackets.yaml');
      if (!response.ok) {
        console.error('Failed to fetch YAML file');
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
      console.error('Error reading or parsing YAML file:', error);
      setTaxBrackets(null);
    }
  };
  

  useEffect(() => {
    console.log("==================selectedState", selectedState);
    findStringInYaml(selectedState);
}, [selectedState]);  // Add selectedState as a dependency



const parseYamlFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const yamlContent = yaml.load(e.target.result);  // Parse the YAML content
        console.log('Parsed YAML:', yamlContent);  // Log the parsed YAML content
    
        // Check if the YAML is an array
        if (!Array.isArray(yamlContent)) {
            alert("Invalid YAML file format. Please upload a valid YAML file.");
            console.log("Invalid YAML file format. Please upload a valid YAML file.");
            setYamlError("Invalid YAML file format. Please upload a valid YAML file.");
            return;  // Stop further processing
        }
    
        let stateFound = false; // To track if selectedState is found
    
        // Loop through each state entry to check if it has the required fields
        for (let i = 0; i < yamlContent.length; i++) {
            const state = yamlContent[i];
            
            // Check if the state has a 'state' field
            if (!state.state) {
                alert(`Invalid YAML file format. Please upload a valid YAML file.`);
                console.log(`Invalid YAML file format. Please upload a valid YAML file.`);
                setYamlError(`Invalid YAML file format. Please upload a valid YAML file.`);
                return;
            }
    
            // Check if this state matches the selectedState
            if (state.state === selectedState) {
                stateFound = true; // Mark as found
            }
    
            // Check if singleIncomeTaxBrackets and marriedIncomeTaxBrackets exist and are arrays
            if (!Array.isArray(state.singleIncomeTaxBrackets) || !Array.isArray(state.marriedIncomeTaxBrackets)) {
                alert(`Invalid YAML file format. Please upload a valid YAML file.`);
                console.log(`Invalid YAML file format. Please upload a valid YAML file.`);
                setYamlError(`Invalid YAML file format. Please upload a valid YAML file.`);
                return;
            }
    
            // Function to check if each bracket has the required fields
            const checkBrackets = (brackets, bracketType) => {
                for (let j = 0; j < brackets.length; j++) {
                    const bracket = brackets[j];
    
                    // Check if 'rate', 'lower', 'upper' fields exist and are valid numbers
                    console.log(`Checking bracket ${bracketType} at index ${j}:`, bracket);  // Debugging line
                    if (typeof bracket.rate !== 'number' || typeof bracket.lower !== 'number' || typeof bracket.upper !== 'number' && bracket.upper !== 'infinity') {
                        alert(`Invalid YAML file format. Please upload a valid YAML file.`);
                        console.log(`Invalid YAML file format. Please upload a valid YAML file.`);
                        setYamlError(`Invalid YAML file format. Please upload a valid YAML file.`);
                        return false;  // Stop further checking
                    }
    
                    // Check if 'fixedAmount' is present and is a number (it should be optional)
                    if (bracket.fixedAmount && typeof bracket.fixedAmount !== 'number') {
                        alert(`Invalid YAML file format. Please upload a valid YAML file.`);
                        console.log(`Invalid YAML file format. Please upload a valid YAML file.`);
                        setYamlError(`Invalid YAML file format. Please upload a valid YAML file.`);
                        return false;  // Stop further checking
                    }
    
                    // Special check for 'upper' being 'infinity'
                    if (bracket.upper === 'infinity') {
                        // Allow 'infinity' as a valid value
                        continue;
                    }
                }
                return true;
            };
    
            // Check if the single and married tax brackets are correct
            if (!checkBrackets(state.singleIncomeTaxBrackets, 'singleIncomeTaxBrackets') || !checkBrackets(state.marriedIncomeTaxBrackets, 'marriedIncomeTaxBrackets')) {
                return;  // If there's an error in the brackets, stop processing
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
        console.error('Error parsing YAML:', error);
        setYamlError("Invalid YAML file format. Please upload a valid YAML file.");
    }
    
    
    
    
    };
    reader.readAsText(file);
};


    // Investment related state
    const [investmentTypes, setInvestmentTypes] = useState([]);
    const [investments, setInvestments] = useState([]);
    const [newInvestment, setNewInvestment] = useState({
        investmentType: '',
        value: '',
        taxStatus: 'Non Tax Retirement'
    });

    // eventseries state
    const [eventSeries, setEventSeries] = useState([]);
    const [newEventSeries, setNewEventSeries] = useState({
      name: '',
      description: '',
      start: {
        type: '',
        distribution: null,
        event: null
      },
      duration: null,
      type: '',
      specifications: null,
      // Income-specific fields
      incomeDetails: {
        initialAmount: '',
        expectedChange: {
          type: 'percentage', // or 'fixed'
          value: ''
        },
        inflationAdjusted: false,
        userPercent: '',
        isSocialSecurity: false
      },
      expenseDetails: {
        initialAmount: '',
        expectedChange: {
          type: 'percentage', // or 'fixed'
          value: ''
        },
        inflationAdjusted: false,
        userPercent: '',
        isDiscretionary: false
      },
      investDetails: {
        isGlidePath: false,
        strategy: [],
        fixedPercentages: [], 
        glidePathStart: [],
        glidePathEnd: [],
        maximumCash: ''
      },
      rebalanceDetails: {
        isGlidePath: false,
        strategy: [],
        fixedPercentages: [], 
        glidePathStart: [],
        glidePathEnd: [],
      }
    });
    const startYearDistribution = createDistributionState();
    const durationDistribution = createDistributionState();

    const handleAddEventSeries = () => {
      // Validate required fields
      if (!newEventSeries.name || !newEventSeries.start.type || 
          !newEventSeries.duration || !newEventSeries.type || 
          !newEventSeries.specifications) {
        alert('Please fill in all required fields');
        return;
      }
    
      // Add to list of event series
      setEventSeries([
        ...eventSeries, 
        { 
          ...newEventSeries, 
          id: Date.now().toString() // temporary ID generation
        }
      ]);
    
      // Reset the form
      setNewEventSeries({
        name: '',
        description: '',
        start: {
          type: '',
          distribution: null,
          event: null
        },
        duration: null,
        type: '',
        specifications: null
      });
    };
    
    // Strategies state
    const [spendingStrategy, setSpendingStrategy] = useState('fixed');
    const [spendingAmount, setSpendingAmount] = useState('');
    const [spendingPercentage, setSpendingPercentage] = useState('');
    const [spendingFloor, setSpendingFloor] = useState('');
    const [spendingCeiling, setSpendingCeiling] = useState('');
    const [withdrawalStrategy, setWithdrawalStrategy] = useState('proportional');
    
    // RMD Settings
    const [rmdsEnabled, setRmdsEnabled] = useState(true);
    const [rmdsStartAge, setRmdsStartAge] = useState('73');
    
    // Roth Settings
    const [rothMaxConversion, setRothMaxConversion] = useState('');
    const [rothTaxBracket, setRothTaxBracket] = useState('22%');
    const [rothStartAge, setRothStartAge] = useState('');
    const [rothEndAge, setRothEndAge] = useState('');

    // Get investment types **NOT IMPLEMENTED IN SERVER**
    useEffect(() => {
        const fetchInvestmentTypes = async () => {
            try {
                const response = await axios.get('http://localhost:8000/test/InvestmentType');
                setInvestmentTypes(response.data);
                if (response.data.length > 0) {
                    setNewInvestment(prev => ({...prev, investmentType: response.data[0]._id}));
                }
            } catch (error) {
                console.error('Error fetching investment types:', error);
            }
        };
        
        fetchInvestmentTypes();
    },);
    
    // Handle adding a new investment
    const handleAddInvestment = () => {
        if (!newInvestment.investmentType || !newInvestment.value) {
            alert('Please fill in all investment fields');
            return;
        }
        
        setInvestments([...investments, {...newInvestment, id: Date.now()}]);
        setNewInvestment({
            investmentType: investmentTypes.length > 0 ? investmentTypes[0]._id : '',
            value: '',
            taxStatus: 'Non Tax Retirement'
        });
    };
    
    // Handle removing an investment
    const handleRemoveInvestment = (id) => {
        setInvestments(investments.filter(investment => investment.id !== id));
    };
    
    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const currentYear = new Date().getFullYear();

        if (!name || !/^[a-zA-Z\s'-]+$/.test(name)) {
          alert("Please enter a valid name (letters, spaces, hyphens and apostrophes only)");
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

        if (userLifeExpectancy) {
            const age = parseInt(userLifeExpectancyValue);
            if (isNaN(age) || age < 0 || age > 120) {
                alert("Please enter a valid life expectancy age");
                return;
            }

            if (parseInt(userLifeExpectancyValue) < currentYear - parseInt(birthYear)) {
                alert("Life expectancy cannot be less than current age");
                return;
            }
        }

        if (isMarried) {
            if (!spouseBirthYear) {
                alert("Please enter spouse's year of birth");
                return;
            }
            if (parseInt(spouseBirthYear) < 1900 || parseInt(spouseBirthYear) > currentYear) {
                alert("Invalid spouse birth year");
                return;
            }

            if (spouseLifeExpectancy) {
                const age = parseInt(spouseLifeExpectancyValue);
                if (isNaN(age) || age < 0 || age > 120) {
                    alert("Please enter a valid spouse life expectancy age");
                    return;
                }

                if (parseInt(spouseLifeExpectancyValue) < currentYear - parseInt(spouseBirthYear)) {
                    alert("Spouse life expectancy cannot be less than current age");
                    return;
                }
            }
        }
        if(yamlError) {
            alert("Please select a state or upload a correctly formatted state tax YAML file; otherwise the the financial projections will ignore state income tax.");
            setYamlError("");
            return;
        }
        else if(!selectedState && !yamlFile){
            alert("Please select a state or upload a formatted state tax YAML file.");
            return;
        }
        else if (taxBrackets==null && !yamlFile) {
            alert("Please upload a state tax YAML file.");
            return;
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

              <div>
                <div className="form-label">Life Expectancy</div>
                <div className="input-row">
                  <select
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
                    <input
                      placeholder="User Life Expectancy"
                      value={userLifeExpectancyValue}
                      onChange={(e) =>
                        setUserLifeExpectancyValue(e.target.value)
                      }
                      className="input-field"
                    />
                  )}
                </div>
              </div>

              <div>
                <div className="form-label">Marital Status</div>
                <div className="vertical-centered">
                  <select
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

              <div>
                <div className="form-label">Financial Goal</div>
                <div className="input-row">
                  <input
                    placeholder="Amount"
                    type="number"
                    value={financialGoal}
                    onChange={(e) => setFinancialGoal(e.target.value)}
                    className="input-field flex"
                    required
                  />
                </div>
              </div>

              <div>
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
              <div>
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
            <div>
              <div className="section-header">Event Series Management</div>
              <div>
                <div className="form-label">Add New Event Series</div>
                <div className="input-row" style={{ marginBottom: "10px" }}>
                  {/* Name Input */}
                  <input
                    placeholder="Event Series Name"
                    type="text"
                    value={newEventSeries.name}
                    onChange={(e) =>
                      setNewEventSeries({
                        ...newEventSeries,
                        name: e.target.value,
                      })
                    }
                    className="input-field flex"
                  />

                  {/* Description Input (Optional) */}
                  <input
                    placeholder="Description (Optional)"
                    type="text"
                    value={newEventSeries.description || ""}
                    onChange={(e) =>
                      setNewEventSeries({
                        ...newEventSeries,
                        description: e.target.value,
                      })
                    }
                    className="input-field flex"
                  />

                  {/* Start Type Selector */}
                  <select
                    value={newEventSeries.start?.type || ""}
                    onChange={(e) =>
                      setNewEventSeries({
                        ...newEventSeries,
                        start: {
                          ...newEventSeries.start,
                          type: e.target.value,
                        },
                      })
                    }
                    className="input-field flex"
                  >
                    <option value="">Select Start Type</option>
                    <option value="Distribution">Distribution</option>
                    <option value="EventStart">Event Start</option>
                    <option value="EventEnd">Event End</option>
                  </select>
                </div>
                {newEventSeries.start?.type === "Distribution" && (
                  <DistributionSelector state={startYearDistribution} />
                )}

                {(newEventSeries.start?.type === "EventStart" ||
                  newEventSeries.start?.type === "EventEnd") && (
                  <div className="input-row" style={{ marginBottom: "10px" }}>
                    <select
                      value={newEventSeries.start.event || ""}
                      onChange={(e) =>
                        setNewEventSeries({
                          ...newEventSeries,
                          start: {
                            ...newEventSeries.start,
                            event: e.target.value,
                          },
                        })
                      }
                      className="input-field flex"
                    >
                      <option value="">Select Event Series</option>
                      {eventSeries.map((series) => (
                        <option key={series._id} value={series._id}>
                          {series.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <div className="form-label">Duration</div>
                  <DistributionSelector state={durationDistribution} />
                </div>

                {/* Event Series Type Selector */}
                <div className="input-row" style={{ marginBottom: "10px" }}>
                  <select
                    value={newEventSeries.type || ""}
                    onChange={(e) =>
                      setNewEventSeries({
                        ...newEventSeries,
                        type: e.target.value,
                      })
                    }
                    className="input-field flex"
                  >
                    <option value="">Select Event Series Type</option>
                    <option value="IncomeEventSeries">Income</option>
                    <option value="ExpenseEventSeries">Expense</option>
                    <option value="InvestEventSeries">Invest</option>
                    <option value="RebalanceEventSeries">Rebalance</option>
                  </select>
                </div>

                {newEventSeries.type === "IncomeEventSeries" && (
                  <div>
                    <div className="form-label">Income Series Fields</div>
                    <div className="input-row" style={{ marginBottom: "10px" }}>
                      {/* Initial Amount */}
                      <input
                        placeholder="Initial Amount"
                        type="number"
                        value={newEventSeries.incomeDetails.initialAmount}
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            incomeDetails: {
                              ...newEventSeries.incomeDetails,
                              initialAmount: e.target.value,
                            },
                          })
                        }
                        className="input-field flex"
                        required
                      />

                      {/* Expected Change Type */}
                      <select
                        value={newEventSeries.incomeDetails.expectedChange.type}
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            incomeDetails: {
                              ...newEventSeries.incomeDetails,
                              expectedChange: {
                                ...newEventSeries.incomeDetails.expectedChange,
                                type: e.target.value,
                              },
                            },
                          })
                        }
                        className="input-field flex"
                      >
                        <option value="percentage">Percentage Change</option>
                        <option value="fixed">Fixed Amount Change</option>
                      </select>

                      {/* Expected Change Value */}
                      <input
                        placeholder="Change Amount/Percentage"
                        type="number"
                        value={
                          newEventSeries.incomeDetails.expectedChange.value
                        }
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            incomeDetails: {
                              ...newEventSeries.incomeDetails,
                              expectedChange: {
                                ...newEventSeries.incomeDetails.expectedChange,
                                value: e.target.value,
                              },
                            },
                          })
                        }
                        className="input-field flex"
                        required
                      />
                    </div>

                    <div className="input-row" style={{ marginBottom: "10px" }}>
                      {/* Inflation Adjusted Checkbox */}
                      <label className="checkbox-container flex">
                        <input
                          type="checkbox"
                          checked={
                            newEventSeries.incomeDetails.inflationAdjusted
                          }
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              incomeDetails: {
                                ...newEventSeries.incomeDetails,
                                inflationAdjusted: e.target.checked,
                              },
                            })
                          }
                        />
                        Inflation Adjusted
                      </label>

                      {/* User Percent (Optional) */}
                      {isMarried && (
                        <input
                          placeholder="User Percent (Optional)"
                          type="number"
                          value={newEventSeries.incomeDetails.userPercent}
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              incomeDetails: {
                                ...newEventSeries.incomeDetails,
                                userPercent: e.target.value,
                              },
                            })
                          }
                          className="input-field flex"
                        />
                      )}

                      {/* Social Security Checkbox */}
                      <label className="checkbox-container flex">
                        <input
                          type="checkbox"
                          checked={
                            newEventSeries.incomeDetails.isSocialSecurity
                          }
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              incomeDetails: {
                                ...newEventSeries.incomeDetails,
                                isSocialSecurity: e.target.checked,
                              },
                            })
                          }
                        />
                        Is Social Security
                      </label>
                    </div>
                  </div>
                )}

                {newEventSeries.type === "ExpenseEventSeries" && (
                  <div>
                    <div className="form-label">Expense Series Fields</div>
                    <div className="input-row" style={{ marginBottom: "10px" }}>
                      {/* Initial Amount */}
                      <input
                        placeholder="Initial Amount"
                        type="number"
                        value={newEventSeries.expenseDetails.initialAmount}
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            expenseDetails: {
                              ...newEventSeries.expenseDetails,
                              initialAmount: e.target.value,
                            },
                          })
                        }
                        className="input-field flex"
                        required
                      />

                      {/* Expected Change Type */}
                      <select
                        value={
                          newEventSeries.expenseDetails.expectedChange.type
                        }
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            expenseDetails: {
                              ...newEventSeries.expenseDetails,
                              expectedChange: {
                                ...newEventSeries.expenseDetails.expectedChange,
                                type: e.target.value,
                              },
                            },
                          })
                        }
                        className="input-field flex"
                      >
                        <option value="percentage">Percentage Change</option>
                        <option value="fixed">Fixed Amount Change</option>
                      </select>

                      {/* Expected Change Value */}
                      <input
                        placeholder="Change Amount/Percentage"
                        type="number"
                        value={
                          newEventSeries.expenseDetails.expectedChange.value
                        }
                        onChange={(e) =>
                          setNewEventSeries({
                            ...newEventSeries,
                            expenseDetails: {
                              ...newEventSeries.expenseDetails,
                              expectedChange: {
                                ...newEventSeries.expenseDetails.expectedChange,
                                value: e.target.value,
                              },
                            },
                          })
                        }
                        className="input-field flex"
                        required
                      />
                    </div>

                    <div className="input-row" style={{ marginBottom: "10px" }}>
                      {/* Inflation Adjusted Checkbox */}
                      <label className="checkbox-container flex">
                        <input
                          type="checkbox"
                          checked={
                            newEventSeries.expenseDetails.inflationAdjusted
                          }
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              expenseDetails: {
                                ...newEventSeries.expenseDetails,
                                inflationAdjusted: e.target.checked,
                              },
                            })
                          }
                        />
                        Inflation Adjusted
                      </label>

                      {/* User Percent (Optional) */}
                      {isMarried && (
                        <input
                          placeholder="User Percent (Optional)"
                          type="number"
                          value={newEventSeries.expenseDetails.userPercent}
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              expenseDetails: {
                                ...newEventSeries.expenseDetails,
                                userPercent: e.target.value,
                              },
                            })
                          }
                          className="input-field flex"
                        />
                      )}

                      {/* Social Security Checkbox */}
                      <label className="checkbox-container flex">
                        <input
                          type="checkbox"
                          checked={
                            newEventSeries.expenseDetails.isDiscretionary
                          }
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              expenseDetails: {
                                ...newEventSeries.expenseDetails,
                                isDiscretionary: e.target.checked,
                              },
                            })
                          }
                        />
                        Is Discretionary
                      </label>
                    </div>
                  </div>
                )}

                {newEventSeries.type === "InvestEventSeries" && (
                  <div>
                    <div className="form-label">Invest Series Fields</div>
                    <div>
                      {/* Glide Path Toggle */}
                      <div
                        className="input-row"
                        style={{ marginBottom: "10px" }}
                      >
                        <label className="checkbox-container flex">
                          <input
                            type="checkbox"
                            checked={newEventSeries.investDetails.isGlidePath}
                            onChange={(e) =>
                              setNewEventSeries({
                                ...newEventSeries,
                                investDetails: {
                                  ...newEventSeries.investDetails,
                                  isGlidePath: e.target.checked,
                                  // Reset opposite type's percentages when switching
                                  ...(e.target.checked
                                    ? { fixedPercentages: [] }
                                    : { glidePathStart: [], glidePathEnd: [] }),
                                },
                              })
                            }
                          />
                          Use Glide Path
                        </label>

                        {/* Maximum Cash Input */}
                        <input
                          placeholder="Maximum Cash Amount"
                          type="number"
                          value={newEventSeries.rebalanceDetails.maximumCash}
                          onChange={(e) =>
                            setNewEventSeries({
                              ...newEventSeries,
                              rebalanceDetails: {
                                ...newEventSeries.rebalanceDetails,
                                maximumCash: e.target.value,
                              },
                            })
                          }
                          className="input-field flex"
                          required
                        />
                      </div>

                      {/* Investment Strategy Selection */}
                      <div className="form-group">
                        <div className="form-label">
                          Select Investments for Strategy
                        </div>
                        <div
                          className="input-row"
                          style={{ marginBottom: "10px", flexWrap: "wrap" }}
                        >
                          {investments.map((investment) => (
                            <label
                              key={investment._id}
                              className="checkbox-container flex"
                              style={{ marginRight: "10px" }}
                            >
                              <input
                                type="checkbox"
                                checked={newEventSeries.investDetails.strategy.some(
                                  (strategyInv) =>
                                    strategyInv === investment._id
                                )}
                                onChange={(e) =>
                                  setNewEventSeries({
                                    ...newEventSeries,
                                    investDetails: {
                                      ...newEventSeries.investDetails,
                                      strategy: e.target.checked
                                        ? [
                                            ...newEventSeries.investDetails
                                              .strategy,
                                            investment._id,
                                          ]
                                        : newEventSeries.investDetails.strategy.filter(
                                            (invId) => invId !== investment._id
                                          ),
                                    },
                                  })
                                }
                              />
                              {investment.name}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Fixed Percentages or Glide Path Inputs */}
                      {!newEventSeries.investDetails.isGlidePath ? (
                        <div className="form-group">
                          <div className="form-label">
                            Fixed Percentages for Selected Investments
                          </div>
                          {newEventSeries.investDetails.strategy.map(
                            (investmentId, index) => {
                              const investment = investments.find(
                                (inv) => inv._id === investmentId
                              );
                              return (
                                <div
                                  key={investmentId}
                                  className="input-row"
                                  style={{ marginBottom: "10px" }}
                                >
                                  <input
                                    placeholder={`${investment.name} Percentage`}
                                    type="number"
                                    value={
                                      newEventSeries.investDetails
                                        .fixedPercentages[index] || ""
                                    }
                                    onChange={(e) => {
                                      const newPercentages = [
                                        ...(newEventSeries.investDetails
                                          .fixedPercentages || []),
                                      ];
                                      newPercentages[index] = Number(
                                        e.target.value
                                      );

                                      setNewEventSeries({
                                        ...newEventSeries,
                                        investDetails: {
                                          ...newEventSeries.investDetails,
                                          fixedPercentages: newPercentages,
                                        },
                                      });
                                    }}
                                    className="input-field flex"
                                    min="0"
                                    max="100"
                                  />
                                </div>
                              );
                            }
                          )}
                          <div className="form-label">
                            Total Percentage:{" "}
                            {(
                              newEventSeries.investDetails.fixedPercentages ||
                              []
                            )
                              .reduce((sum, p) => sum + (Number(p) || 0), 0)
                              .toFixed(2)}
                            %
                          </div>
                        </div>
                      ) : (
                        <div className="form-group">
                          <div className="form-label">
                            Glide Path Percentages
                          </div>
                          {/* Start Year Percentages */}
                          <div className="form-label">Initial Percentages</div>
                          {newEventSeries.investDetails.strategy.map(
                            (investmentId, index) => {
                              const investment = investments.find(
                                (inv) => inv._id === investmentId
                              );
                              return (
                                <div
                                  key={investmentId}
                                  className="input-row"
                                  style={{ marginBottom: "10px" }}
                                >
                                  <input
                                    placeholder={`${investment.name} Initial Percentage`}
                                    type="number"
                                    value={
                                      newEventSeries.investDetails
                                        .glidePathStart[index] || ""
                                    }
                                    onChange={(e) => {
                                      const newStartPercentages = [
                                        ...(newEventSeries.investDetails
                                          .glidePathStart || []),
                                      ];
                                      newStartPercentages[index] = Number(
                                        e.target.value
                                      );

                                      setNewEventSeries({
                                        ...newEventSeries,
                                        investDetails: {
                                          ...newEventSeries.investDetails,
                                          glidePathStart: newStartPercentages,
                                        },
                                      });
                                    }}
                                    className="input-field flex"
                                    min="0"
                                    max="100"
                                  />
                                </div>
                              );
                            }
                          )}
                          <div className="form-label">
                            Total Initial Percentage:{" "}
                            {(newEventSeries.investDetails.glidePathStart || [])
                              .reduce((sum, p) => sum + (Number(p) || 0), 0)
                              .toFixed(2)}
                            %{/* End Year Percentages */}
                            <div className="form-label">Final Percentages</div>
                            {newEventSeries.investDetails.strategy.map(
                              (investmentId, index) => {
                                const investment = investments.find(
                                  (inv) => inv._id === investmentId
                                );
                                return (
                                  <div
                                    key={investmentId}
                                    className="input-row"
                                    style={{ marginBottom: "10px" }}
                                  >
                                    <input
                                      placeholder={`${investment.name} Final Percentage`}
                                      type="number"
                                      value={
                                        newEventSeries.investDetails
                                          .glidePathEnd[index] || ""
                                      }
                                      onChange={(e) => {
                                        const newEndPercentages = [
                                          ...(newEventSeries.investDetails
                                            .glidePathEnd || []),
                                        ];
                                        newEndPercentages[index] = Number(
                                          e.target.value
                                        );

                                        setNewEventSeries({
                                          ...newEventSeries,
                                          investDetails: {
                                            ...newEventSeries.investDetails,
                                            glidePathEnd: newEndPercentages,
                                          },
                                        });
                                      }}
                                      className="input-field flex"
                                      min="0"
                                      max="100"
                                    />
                                  </div>
                                );
                              }
                            )}
                            <div className="form-label">
                              Total Final Percentage:{" "}
                              {(newEventSeries.investDetails.glidePathEnd || [])
                                .reduce((sum, p) => sum + (Number(p) || 0), 0)
                                .toFixed(2)}
                              %
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {newEventSeries.type === "RebalanceEventSeries" && (
                  <div>
                    <div className="form-label">Rebalance Series Fields</div>
                    <div>
                      {/* Glide Path Toggle */}
                      <div
                        className="input-row"
                        style={{ marginBottom: "10px" }}
                      >
                        <label className="checkbox-container flex">
                          <input
                            type="checkbox"
                            checked={
                              newEventSeries.rebalanceDetails.isGlidePath
                            }
                            onChange={(e) =>
                              setNewEventSeries({
                                ...newEventSeries,
                                rebalanceDetails: {
                                  ...newEventSeries.rebalanceDetails,
                                  isGlidePath: e.target.checked,
                                  // Reset opposite type's percentages when switching
                                  ...(e.target.checked
                                    ? { fixedPercentages: [] }
                                    : { glidePathStart: [], glidePathEnd: [] }),
                                },
                              })
                            }
                          />
                          Use Glide Path
                        </label>
                      </div>

                      {/* Investment Strategy Selection */}
                      <div className="form-group">
                        <div className="form-label">
                          Select Investments for Strategy
                        </div>
                        <div
                          className="input-row"
                          style={{ marginBottom: "10px", flexWrap: "wrap" }}
                        >
                          {investments.map((investment) => (
                            <label
                              key={investment._id}
                              className="checkbox-container flex"
                              style={{ marginRight: "10px" }}
                            >
                              <input
                                type="checkbox"
                                checked={newEventSeries.rebalanceDetails.strategy.some(
                                  (strategyInv) =>
                                    strategyInv === investment._id
                                )}
                                onChange={(e) =>
                                  setNewEventSeries({
                                    ...newEventSeries,
                                    rebalanceDetails: {
                                      ...newEventSeries.rebalanceDetails,
                                      strategy: e.target.checked
                                        ? [
                                            ...newEventSeries.rebalanceDetails
                                              .strategy,
                                            investment._id,
                                          ]
                                        : newEventSeries.rebalanceDetails.strategy.filter(
                                            (invId) => invId !== investment._id
                                          ),
                                    },
                                  })
                                }
                              />
                              {investment.name}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Fixed Percentages or Glide Path Inputs */}
                      {!newEventSeries.rebalanceDetails.isGlidePath ? (
                        <div className="form-group">
                          <div className="form-label">
                            Fixed Percentages for Selected Investments
                          </div>
                          {newEventSeries.rebalanceDetails.strategy.map(
                            (investmentId, index) => {
                              const investment = investments.find(
                                (inv) => inv._id === investmentId
                              );
                              return (
                                <div
                                  key={investmentId}
                                  className="input-row"
                                  style={{ marginBottom: "10px" }}
                                >
                                  <input
                                    placeholder={`${investment.name} Percentage`}
                                    type="number"
                                    value={
                                      newEventSeries.rebalanceDetails
                                        .fixedPercentages[index] || ""
                                    }
                                    onChange={(e) => {
                                      const newPercentages = [
                                        ...(newEventSeries.rebalanceDetails
                                          .fixedPercentages || []),
                                      ];
                                      newPercentages[index] = Number(
                                        e.target.value
                                      );

                                      setNewEventSeries({
                                        ...newEventSeries,
                                        rebalanceDetails: {
                                          ...newEventSeries.rebalanceDetails,
                                          fixedPercentages: newPercentages,
                                        },
                                      });
                                    }}
                                    className="input-field flex"
                                    min="0"
                                    max="100"
                                  />
                                </div>
                              );
                            }
                          )}
                          <div className="form-label">
                            Total Percentage:{" "}
                            {(
                              newEventSeries.rebalanceDetails
                                .fixedPercentages || []
                            )
                              .reduce((sum, p) => sum + (Number(p) || 0), 0)
                              .toFixed(2)}
                            %
                          </div>
                        </div>
                      ) : (
                        <div className="form-group">
                          <div className="form-label">
                            Glide Path Percentages
                          </div>
                          {/* Start Year Percentages */}
                          <div className="form-label">Initial Percentages</div>
                          {newEventSeries.rebalanceDetails.strategy.map(
                            (investmentId, index) => {
                              const investment = investments.find(
                                (inv) => inv._id === investmentId
                              );
                              return (
                                <div
                                  key={investmentId}
                                  className="input-row"
                                  style={{ marginBottom: "10px" }}
                                >
                                  <input
                                    placeholder={`${investment.name} Initial Percentage`}
                                    type="number"
                                    value={
                                      newEventSeries.rebalanceDetails
                                        .glidePathStart[index] || ""
                                    }
                                    onChange={(e) => {
                                      const newStartPercentages = [
                                        ...(newEventSeries.rebalanceDetails
                                          .glidePathStart || []),
                                      ];
                                      newStartPercentages[index] = Number(
                                        e.target.value
                                      );

                                      setNewEventSeries({
                                        ...newEventSeries,
                                        rebalanceDetails: {
                                          ...newEventSeries.rebalanceDetails,
                                          glidePathStart: newStartPercentages,
                                        },
                                      });
                                    }}
                                    className="input-field flex"
                                    min="0"
                                    max="100"
                                  />
                                </div>
                              );
                            }
                          )}
                          <div className="form-label">
                            Total Initial Percentage:{" "}
                            {(
                              newEventSeries.rebalanceDetails.glidePathStart ||
                              []
                            )
                              .reduce((sum, p) => sum + (Number(p) || 0), 0)
                              .toFixed(2)}
                            %{/* End Year Percentages */}
                            <div className="form-label">Final Percentages</div>
                            {newEventSeries.rebalanceDetails.strategy.map(
                              (investmentId, index) => {
                                const investment = investments.find(
                                  (inv) => inv._id === investmentId
                                );
                                return (
                                  <div
                                    key={investmentId}
                                    className="input-row"
                                    style={{ marginBottom: "10px" }}
                                  >
                                    <input
                                      placeholder={`${investment.name} Final Percentage`}
                                      type="number"
                                      value={
                                        newEventSeries.rebalanceDetails
                                          .glidePathEnd[index] || ""
                                      }
                                      onChange={(e) => {
                                        const newEndPercentages = [
                                          ...(newEventSeries.rebalanceDetails
                                            .glidePathEnd || []),
                                        ];
                                        newEndPercentages[index] = Number(
                                          e.target.value
                                        );

                                        setNewEventSeries({
                                          ...newEventSeries,
                                          rebalanceDetails: {
                                            ...newEventSeries.rebalanceDetails,
                                            glidePathEnd: newEndPercentages,
                                          },
                                        });
                                      }}
                                      className="input-field flex"
                                      min="0"
                                      max="100"
                                    />
                                  </div>
                                );
                              }
                            )}
                            <div className="form-label">
                              Total Final Percentage:{" "}
                              {(
                                newEventSeries.rebalanceDetails.glidePathEnd ||
                                []
                              )
                                .reduce((sum, p) => sum + (Number(p) || 0), 0)
                                .toFixed(2)}
                              %
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddEventSeries}
                  className="button secondary"
                >
                  Add Event Series
                </button>
              </div>

              {/* Event Series List */}
              <div className="form-group">
                <div className="form-label">Your Event Series</div>
                {eventSeries.length === 0 ? (
                  <p>No event series added yet.</p>
                ) : (
                  <div className="event-series-list">
                    {eventSeries.map((series, index) => (
                      <div
                        key={series.id || index}
                        className="event-series-item"
                      >
                        <div>
                          <strong>{series.name}</strong>
                          <div>
                            Type: {series.type}
                            {series.start && ` - Start: ${series.start.type}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveEventSeries(series.id)}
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

          {/* STRATEGIES SECTION */}
          {activeSection === "strategies" && (
            <div>
              <div className="section-header">Financial Strategies</div>

              <div>
                <div className="form-label">Spending Strategy</div>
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
                    onChange={(e) =>
                      setRothEnabled(e.target.value === "Enabled")
                    }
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

              <div className="form-group">
                <div className="form-label">
                  Required Minimum Distributions (RMDs)
                </div>
                <div className="vertical-centered">
                  <select
                    value={rmdsEnabled ? "Enabled" : "Disabled"}
                    onChange={(e) =>
                      setRmdsEnabled(e.target.value === "Enabled")
                    }
                    className="input-field"
                  >
                    <option>Enabled</option>
                    <option>Disabled</option>
                  </select>
                </div>

                {rmdsEnabled && (
                  <div className="input-row margin-top">
                    <input
                      placeholder="Start Age"
                      type="number"
                      value={rmdsStartAge}
                      onChange={(e) => setRmdsStartAge(e.target.value)}
                      className="input-field"
                    />
                  </div>
                )}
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