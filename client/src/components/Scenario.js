import React, {useState, useRef, useEffect} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import '../stylesheets/Scenario.css';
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
    const [isMarried, setIsMarried] = useState(false);
    const [userLifeExpectancy, setUserLifeExpectancy] = useState(false);
    const [userLifeExpectancyValue, setUserLifeExpectancyValue] = useState('');
    const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
    const [spouseLifeExpectancyValue, setSpouseLifeExpectancyValue] = useState('');
    const [fixedInflationAssumption, setFixedInflationAssumption] = useState(false);
    const [inflationPercentage, setInflationPercentage] = useState('');
    const [rothEnabled, setRothEnabled] = useState(true);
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

            // Validate the required fields based on the expected format
            if (!yamlContent.name || !yamlContent.maritalStatus || !yamlContent.birthYears || !yamlContent.lifeExpectancy || !yamlContent.investmentTypes) {
                alert("Invalid YAML format: Missing required fields (name, maritalStatus, birthYears, lifeExpectancy, or investmentTypes).");
                console.log("Invalid YAML format: Missing required fields (name, maritalStatus, birthYears, lifeExpectancy, or investmentTypes).");
                setYamlError("Invalid YAML format: Missing required fields (name, maritalStatus, birthYears, lifeExpectancy, or investmentTypes).");
                return;  // Stop further processing
            }

            // Check if birthYears is an array of length 1 or 2
            if (!Array.isArray(yamlContent.birthYears) || (yamlContent.birthYears.length !== 1 && yamlContent.birthYears.length !== 2)) {
                alert("Invalid YAML format: birthYears should be an array with 1 or 2 elements.");
                console.log("Invalid YAML format: birthYears should be an array with 1 or 2 elements.");
                setYamlError("Invalid YAML format: birthYears should be an array with 1 or 2 elements.");
                return;
            }

            // Check if lifeExpectancy is an array with 1 or 2 elements
            if (!Array.isArray(yamlContent.lifeExpectancy) || (yamlContent.lifeExpectancy.length !== 1 && yamlContent.lifeExpectancy.length !== 2)) {
                alert("Invalid YAML format: lifeExpectancy should be an array with 1 or 2 elements.");
                console.log("Invalid YAML format: lifeExpectancy should be an array with 1 or 2 elements.");
                setYamlError("Invalid YAML format: lifeExpectancy should be an array with 1 or 2 elements.");
                return;
            }

            // Additional checks can be added based on your exact needs
            // Check if each element in investmentTypes is valid
            if (!Array.isArray(yamlContent.investmentTypes) || yamlContent.investmentTypes.length === 0) {
                alert("Invalid YAML format: investmentTypes should be a non-empty array.");
                console.log("Invalid YAML format: investmentTypes should be a non-empty array.");
                setYamlError("Invalid YAML format: investmentTypes should be a non-empty array.");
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
    
    // Basic form refs
    const nameRef = useRef(null);
    const birthYearRef = useRef(null);
    const spouseBirthYearRef = useRef(null);
    const financialGoalRef = useRef(null);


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

        if (parseInt(financialGoalRef.current?.value) < 0) {
            alert("Financial goal cannot be less than 0");
            return;
        }
        if (parseInt(birthYearRef.current?.value) < 1900 || parseInt(birthYearRef.current?.value) > currentYear) {
            alert("Invalid birth year");
            return;
        }

        if (userLifeExpectancy) {
            const age = parseInt(userLifeExpectancyValue);
            if (isNaN(age) || age < 0 || age > 120) {
                alert("Please enter a valid life expectancy age");
                return;
            }

        if (parseInt(userLifeExpectancyValue) < currentYear - parseInt(birthYearRef.current?.value)) {
            alert("Life expectancy cannot be less than current age");
            return;
          }
        }

        if (isMarried) {
            if (!spouseBirthYearRef.current?.value) {
                alert("Please enter spouse's year of birth");
                return;
            }
            if (parseInt(spouseBirthYearRef.current?.value) < 1900 || parseInt(spouseBirthYearRef.current?.value) > currentYear) {
                alert("Invalid spouse birth year");
                return;
            }

            if (spouseLifeExpectancy) {
                const age = parseInt(spouseLifeExpectancyValue);
                if (isNaN(age) || age < 0 || age > 120) {
                    alert("Please enter a valid spouse life expectancy age");
                    return;
                }

                if (parseInt(spouseLifeExpectancyValue) < currentYear - parseInt(spouseBirthYearRef.current?.value)) {
                    alert("Spouse life expectancy cannot be less than current age");
                    return;
                }
            }
        }
        if(yamlError) {
            alert("Please select a state or upload a correctly formatted state tax YAML fil; otherwise the the financial projections will ignore state income tax.");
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
    
    return (
      <div className="form-container">
        <h2>Create New Scenario</h2>
        
        {warningMessage && <div className="warning-message">{warningMessage}</div>}
        {/* Section Navigation */}
        <div className="section-navigation">
          <button
            className={`button secondary ${activeSection === "basic" ? "active" : ""}`}
            onClick={() => changeSection("basic")}
          >
            Basic Info
          </button>
          <button
            className={`button secondary ${activeSection === "investments" ? "active" : ""}`}
            onClick={() => changeSection("investments")}
          >
            Investments
          </button>
          <button
            className={`button secondary ${activeSection === "strategies" ? "active" : ""}`}
            onClick={() => changeSection("strategies")}
          >
            Strategies
          </button>
          <button
            className={`button secondary ${activeSection === "settings" ? "active" : ""}`}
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
                ref={nameRef}
                className="input-field"
                required
              />
              <input
                placeholder="Year of Birth"
                ref={birthYearRef}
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
                      placeholder="Age"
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
                    <div className="input-row" style={{marginTop: "8px", flex: 1}}>
                      <input
                        placeholder="Spouse's Year of Birth"
                        ref={spouseBirthYearRef}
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
                          placeholder="Age"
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
                    ref={financialGoalRef}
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
                    <label htmlFor="yaml-upload" className="form-label">Or Upload State Tax YAML File</label>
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
                <div className="input-row" style={{marginBottom: "10px"}}>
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