import React, {useState, useEffect} from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import "../stylesheets/Chart.css";
import GenerateChart from "./GenerateChart";
import Generate1D from "./Generate1D";
import Generate2D from "./Generate2D";

export default function GenerateReport() {
  // simulation count is the number of simulations that have been run
  // numSimulations is the number of simulations that the user wants to run
  const [numSimulations, setNumSimulations] = useState(100);
  const [simulationCount, setSimulationCount] = useState(0);

  const [activeSection, setActiveSection] = useState("reportSelector");
  const [simulationOutput, setSimulationOutput] = useState([]);
  const [scenario, setScenario] = useState({});
  
  // tracks the current simulation set and simulation in that set
  const [currentParamSet, setCurrentParamSet] = useState(1);
  const [currentSimInSet, setCurrentSimInSet] = useState(0);
  const [totalParameterSets, setTotalParameterSets] = useState(0);
  
  // exploration parameters is needed for easy form manipulation
  const [explorationParameters, setExplorationParameters] = useState({
    rothConversionOpt: false,
    eventSeries1: {toggle: false, seriesID: null, startYear: true, lowerBound: 0, upperBound: 0, step: 0},
    eventSeries2: {toggle: false, seriesID: null, startYear: true, lowerBound: 0, upperBound: 0, step: 0},
    initialAmount1: {toggle: false, seriesID: null, lowerBound: 0, upperBound: 0, step: 0},
    initialAmount2: {toggle: false, seriesID: null, lowerBound: 0, upperBound: 0, step: 0},
    investPercentage1: {toggle: false, seriesID: null, lowerBound: 0, upperBound: 0, step: 0},
    investPercentage2: {toggle: false, seriesID: null, lowerBound: 0, upperBound: 0, step: 0}
  });
  const [minParameters, setMinParameters] = useState({});
  const { id } = useParams();

  useEffect(() => {
      const fetchScenario = async () => {
        try {
          const response = await axios.get(
            `http://localhost:8000/test/Scenario/${id}`
          );
          setScenario(response.data);
          console.log("Scenario Data:", response.data);
        } catch (error) {
          console.error("Error fetching scenario:", error);
          alert("Failed to load scenario data. Please try again.");
        }
      };
  
      fetchScenario();
    }, [id]);

  const handleExplorationChange = (e) => {
    const { name, value, type, checked } = e.target;
    const keys = name.split('.');
    
    setExplorationParameters(prevParams => {
      let newState = { ...prevParams };
      let currentLevel = newState;
      
      for (let i = 0; i < keys.length - 1; i++) {
        currentLevel = currentLevel[keys[i]];
      }
      
      let finalValue;
      if (type === 'checkbox') {
        finalValue = checked;
      } else if (type === 'radio') {
        finalValue = value === 'true'; 
      } else {
        finalValue = value;
      }
      
      currentLevel[keys[keys.length - 1]] = finalValue;
      
      return newState;
    });
    console.log("Updated exploration parameters:", explorationParameters);
  };

  // AI Generated, with some modifications
  const validateExplorationParameters = () => {
    const errors = {};
    let toggledCount = 0;
    const toggledSeries = []; // To check for duplicate series IDs if count is 2

    if (explorationParameters.rothConversionOpt && !scenario?.rothConversionOpt) {
      errors.rothConversionOpt = 'Roth Conversion Option is not available for this scenario.';
    }

    const paramKeys = [
      'eventSeries1', 'eventSeries2', 
      'initialAmount1', 'initialAmount2', 
      'investPercentage1', 'investPercentage2'
    ];

    paramKeys.forEach(key => {
      const param = explorationParameters[key];
      if (!(param && param.toggle === true)) { 
        return;
      }
      toggledCount++;
      
      // 1. Validate seriesID
      if (!param.seriesID) {
        errors[`${key}.seriesID`] = 'Please select a series.';
      } else {
          // Store the key and ID for later duplicate check
          toggledSeries.push({ key: key, id: param.seriesID }); 
      }

      // 2. Validate bounds and step are numbers
      const lower = parseFloat(param.lowerBound);
      const upper = parseFloat(param.upperBound);
      const step = parseFloat(param.step);

      if (isNaN(lower)) {
        errors[`${key}.lowerBound`] = 'Lower bound must be a number.';
      }
      if (isNaN(upper)) {
        errors[`${key}.upperBound`] = 'Upper bound must be a number.';
      }
      if (isNaN(step)) {
        errors[`${key}.step`] = 'Step must be a number.';
      }

      // 3. Validate range and step logic
      if (upper < lower) {
        errors[`${key}.upperBound`] = 'Upper bound cannot be less than lower bound.';
      }
      if (step <= 0) {
        errors[`${key}.step`] = 'Step must be positive.';
      }
    });

    // 4. Validate total toggled count
    if (toggledCount > 2) {
      errors.general = 'You can explore a maximum of two parameters simultaneously.';
    }

    // 5. Validate uniqueness if exactly two are toggled
    if (toggledSeries.length === 2) {
      const param1 = toggledSeries[0];
      const param2 = toggledSeries[1];

      // Check if both selected series IDs are valid and identical
      if (param1.id === param2.id) {
        // Extract the base type (e.g., 'eventSeries', 'initialAmount', 'investPercentage')
        const type1 = param1.key.replace(/[0-9]/g, ''); // Remove numbers
        const type2 = param2.key.replace(/[0-9]/g, ''); // Remove numbers

        let samePurpose = false;
        if (type1 === type2) {
          if (type1 === 'eventSeries') {
            // For eventSeries, also check if the parameter type (startYear/duration) is the same
            if (explorationParameters[param1.key].startYear === explorationParameters[param2.key].startYear) {
                samePurpose = true;
              }
          } else {
            // For initialAmount and investPercentage, just matching types is enough
            samePurpose = true;
          }
        }

        if (samePurpose) {
          errors.general = 'Cannot explore the same series for the same purpose twice.';
        }
      }
    }

    
    if (explorationParameters.rothConversionOpt && toggledCount > 0) {
      errors.rothConversionOpt = 'Roth Conversion Option cannot be selected with other parameters.';
    }

    return errors; 
  };

  const generateParameterValues = (params) => {
    // for rothConversionOpt param, run simulations with it on and off
    if (params.rothConversionOpt !== undefined) {
      return [{rothConversionOpt: true}, {rothConversionOpt: false}];
    }
    const paramKeys = Object.keys(params);

    // for 1d exploration
    if (paramKeys.length === 1) {
      const paramKey = paramKeys[0];
      const paramValue = params[paramKey];
      const lowerBound = parseFloat(paramValue.lowerBound);
      const upperBound = parseFloat(paramValue.upperBound);
      const step = parseFloat(paramValue.step);

      if (isNaN(lowerBound) || isNaN(upperBound) || isNaN(step)) {
        console.error("Invalid parameter values:", params);
        return [{}];
      }

      const values = [];
      for (let value = lowerBound; value <= upperBound; value += step) {
        const paramObject = {};
        paramObject[paramKey] = {
          ...paramValue,
          value: parseFloat(value.toFixed(2)),
        };
        values.push(paramObject);
      }
      return values;
    }

    // for 2d exploration
    else if (paramKeys.length === 2) {
      const param1Key = paramKeys[0];
      const param2Key = paramKeys[1];
      const param1 = params[param1Key];
      const param2 = params[param2Key];

      const lowerBound1 = parseFloat(param1.lowerBound);
      const upperBound1 = parseFloat(param1.upperBound);
      const step1 = parseFloat(param1.step);

      const lowerBound2 = parseFloat(param2.lowerBound);
      const upperBound2 = parseFloat(param2.upperBound);
      const step2 = parseFloat(param2.step);

      if (
        isNaN(lowerBound1) ||
        isNaN(upperBound1) ||
        isNaN(step1) ||
        isNaN(lowerBound2) ||
        isNaN(upperBound2) ||
        isNaN(step2)
      ) {
        console.error("Invalid parameter values:", params);
        return [{}];
      }
      const combinedValues = [];
      for (let value1 = lowerBound1; value1 <= upperBound1; value1 += step1) {
        for (let value2 = lowerBound2; value2 <= upperBound2; value2 += step2) {
          const paramObject = {};
          paramObject[param1Key] = {
            ...param1,
            value: parseFloat(value1.toFixed(2)),
          };
          paramObject[param2Key] = {
            ...param2,
            value: parseFloat(value2.toFixed(2)),
          };
          combinedValues.push(paramObject);
        }
      }
      return combinedValues;
    }

    return [{}];
  };

  const runSimulations = async (params) => {
    setActiveSection("runSimulations");
    console.log("Running simulations...");
    const paramValues = generateParameterValues(params);
    const totalResults = [];
    const paramKeys = Object.keys(params);
    setTotalParameterSets(paramValues.length);
    let completedSimulations = 0;   

    for (let paramIndex = 0; paramIndex < paramValues.length; paramIndex++) {
      const paramValue = paramValues[paramIndex];
      setCurrentParamSet(paramIndex + 1);
      setCurrentSimInSet(0);
      let paramResults = [];
      const seedArray = [];
      // generate seeds that are the same for different parameter values
      // but different for each individual simulation iteration
      for (let i = 0; i < numSimulations; i++) {
        seedArray.push(`base-seed-${i}`);
      }
      for (let simIndex = 0; simIndex < numSimulations; simIndex++) {
        try {
          setCurrentSimInSet(simIndex + 1);
          const response = await axios.post(
            `http://localhost:8000/api/scenario/${id}/simulate`, 
            {
              parameters: paramValue,
              seed: seedArray[simIndex],
            },
          );
          paramResults.push(response.data);
          completedSimulations++;
          setSimulationCount(completedSimulations);
        } catch (error) {
          console.error("Error running simulations:", error);
        }
      }
      if (paramKeys.length === 2) {
        const param1Key = paramKeys[0];
        const param2Key = paramKeys[1];
        totalResults.push({
          paramValue: paramValue,
          param1Value: paramValue[param1Key].value,
          param2Value: paramValue[param2Key].value,
          results: paramResults,
        });
      } else if (paramKeys.length === 0) {
        totalResults.push(paramResults);
      } else {
        totalResults.push({
          paramValue: paramValue,
          results: paramResults,
        });
      }
    }
    setSimulationOutput(totalResults);
    console.log(totalResults);
    console.log("Simulation complete.");
  };

  // use minimized parameters to store the parameters that are actually used in the simulation
  const minimizeParameters = () => {
    let minParams = {};
    let count = 0;
    if (explorationParameters.rothConversionOpt) {
      minParams.rothConversionOpt = explorationParameters.rothConversionOpt;
      count++;
    }
    const paramKeys = [
      'eventSeries1', 'eventSeries2', 
      'initialAmount1', 'initialAmount2', 
      'investPercentage1', 'investPercentage2'
    ];
    paramKeys.forEach(key => {
      if (explorationParameters[key].toggle) {
        minParams[key] = explorationParameters[key];
        delete minParams[key].toggle;
        if (minParams[key].seriesID && scenario?.eventSeries) {
          const series = scenario.eventSeries.find(s => s._id === minParams[key].seriesID);
          if (series) {
            minParams[key].seriesName = series.name;
            
            minParams[key].seriesType = series.type;
          }
        }
        count++;
      }
    });
    setMinParameters(minParams);
    console.log("Minimized Parameters:", minParams);
    return {minParams, count};
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    // confirm that parameters are valid
    let validation = validateExplorationParameters();
    console.log("Validation Results:", validation);
    if (Object.keys(validation).length > 0) {
      alert("Please fix the errors in the form before proceeding.\n"+JSON.stringify(validateExplorationParameters(), null, 2));
      return;
    }

    // minimize the parameters and call run simulation
    const {minParams, count} = minimizeParameters();
    await runSimulations(minParams);

    if (count == 0) {
      setActiveSection("charts");
    } else if (count == 1) {
      setActiveSection("1d");
      console.log("1D Chart Section");
    } else {
      setActiveSection("2d");
    }
  };

  return (
    <div>
      {activeSection === "reportSelector" && (
        <div className="form-container">
          <h2>Generate Report</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <div className="form-label">How many simulations would you like to run?</div>
              <input
                placeholder="Simulation Count"
                value={numSimulations}
                onChange={(e) => setNumSimulations(e.target.value)}
                className="input-field"
                type="number"
                min="1"
                required
              />
            </div>
            <div className="section-header">Parameters</div>
            {scenario?.rothConversionOpt && (
              <div className="form-group">
                <label className="chart-checkbox-label">
                  <input 
                    type="checkbox" 
                    name="rothConversionOpt" 
                    checked={explorationParameters.rothConversionOpt} 
                    onChange={e => setExplorationParameters({ ...explorationParameters, rothConversionOpt: e.target.checked })} 
                  />
                  Toggle Roth Conversion Option
                </label>
              </div>
            )}
            <div className="form-group">
              <div className="form-label">Event Series 1</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="eventSeries1.toggle" 
                  checked={explorationParameters.eventSeries1.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Event Series 1
              </label>
              {explorationParameters.eventSeries1.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="eventSeries1Select" className="form-label">Select Event Series:</label>
                  <select 
                    id="eventSeries1Select"
                    name="eventSeries1.seriesID" 
                    value={explorationParameters.eventSeries1.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.map((series) => (
                      // Use series._id as the value and a descriptive name (e.g., eventSeriesName)
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Parameter Type:</div> 
                  <div className="radio-options">
                    <label className="radio-label">
                      <input 
                        type="radio" 
                        name="eventSeries1.startYear" 
                        value="true"
                        checked={explorationParameters.eventSeries1.startYear === true} 
                        onChange={handleExplorationChange} 
                      />
                      Start Year
                    </label>
                    <label className="radio-label">
                      <input 
                        type="radio" 
                        name="eventSeries1.startYear" 
                        value="false"
                        checked={explorationParameters.eventSeries1.startYear === false} 
                        onChange={handleExplorationChange} 
                      />
                      Duration
                    </label>
                  </div>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="eventSeries1.lowerBound"
                    value={explorationParameters.eventSeries1.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="eventSeries1.upperBound"
                    value={explorationParameters.eventSeries1.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="eventSeries1.step"
                    value={explorationParameters.eventSeries1.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <div className="form-label">Event Series 2</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="eventSeries2.toggle" 
                  checked={explorationParameters.eventSeries2.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Event Series 2
              </label>
              {explorationParameters.eventSeries2.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="eventSeries2Select" className="form-label">Select Event Series:</label>
                  <select 
                    id="eventSeries2Select"
                    name="eventSeries2.seriesID" 
                    value={explorationParameters.eventSeries2.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.map((series) => (
                      // Use series._id as the value and a descriptive name (e.g., eventSeriesName)
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Parameter Type:</div> 
                  <div className="radio-options">
                    <label className="radio-label">
                      <input 
                        type="radio" 
                        name="eventSeries2.startYear" 
                        value="true"
                        checked={explorationParameters.eventSeries2.startYear === true} 
                        onChange={handleExplorationChange} 
                      />
                      Start Year
                    </label>
                    <label className="radio-label">
                      <input 
                        type="radio" 
                        name="eventSeries2.startYear" 
                        value="false"
                        checked={explorationParameters.eventSeries2.startYear === false} 
                        onChange={handleExplorationChange} 
                      />
                      Duration
                    </label>
                  </div>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="eventSeries2.lowerBound"
                    value={explorationParameters.eventSeries2.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="eventSeries2.upperBound"
                    value={explorationParameters.eventSeries2.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="eventSeries2.step"
                    value={explorationParameters.eventSeries2.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <div className="form-label">Initial Amount 1</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="initialAmount1.toggle" 
                  checked={explorationParameters.initialAmount1.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Initial Amount 1
              </label>
              {explorationParameters.initialAmount1.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="initialAmount1" className="form-label">Select Income/Expense Series:</label>
                  <select 
                    id="initialAmount1Select"
                    name="initialAmount1.seriesID" 
                    value={explorationParameters.initialAmount1.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.filter(series => series.type === 'IncomeEventSeries' || series.type === 'ExpenseEventSeries').map((series) => (
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="initialAmount1.lowerBound"
                    value={explorationParameters.initialAmount1.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="initialAmount1.upperBound"
                    value={explorationParameters.initialAmount1.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="initialAmount1.step"
                    value={explorationParameters.initialAmount1.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <div className="form-label">Initial Amount 2</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="initialAmount2.toggle" 
                  checked={explorationParameters.initialAmount2.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Initial Amount 2
              </label>
              {explorationParameters.initialAmount2.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="initialAmount2" className="form-label">Select Income/Expense Series:</label>
                  <select 
                    id="initialAmount2Select"
                    name="initialAmount2.seriesID" 
                    value={explorationParameters.initialAmount2.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.filter(series => series.type === 'IncomeEventSeries' || series.type === 'ExpenseEventSeries').map((series) => (
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="initialAmount2.lowerBound"
                    value={explorationParameters.initialAmount2.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="initialAmount2.upperBound"
                    value={explorationParameters.initialAmount2.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="initialAmount2.step"
                    value={explorationParameters.initialAmount2.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <div className="form-label">Invest Percentage 1</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="investPercentage1.toggle" 
                  checked={explorationParameters.investPercentage1.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Invest Percentage 1
              </label>
              {explorationParameters.investPercentage1.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="investPercentage1" className="form-label">Select Income/Expense Series:</label>
                  <select 
                    id="investPercentage1Select"
                    name="investPercentage1.seriesID" 
                    value={explorationParameters.investPercentage1.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.filter(series => series.type === 'InvestEventSeries' && !series.specifications.isGlidePath && series.specifications.fixedPercentages.length===2).map((series) => (
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="investPercentage1.lowerBound"
                    value={explorationParameters.investPercentage1.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="investPercentage1.upperBound"
                    value={explorationParameters.investPercentage1.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="investPercentage1.step"
                    value={explorationParameters.investPercentage1.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <div className="form-group">
              <div className="form-label">Invest Percentage 2</div>
              <label className="chart-checkbox-label">
                <input 
                  type="checkbox" 
                  name="investPercentage2.toggle" 
                  checked={explorationParameters.investPercentage2.toggle} 
                  onChange={handleExplorationChange} 
                />
                Toggle Invest Percentage 2
              </label>
              {explorationParameters.investPercentage2.toggle && scenario?.eventSeries && (
                <div>
                <div className="label-input-row">
                  <label htmlFor="investPercentage2" className="form-label">Select Income/Expense Series:</label>
                  <select 
                    id="investPercentage2Select"
                    name="investPercentage2.seriesID" 
                    value={explorationParameters.investPercentage2.seriesID}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  >
                    <option value="">-- Select an Event Series --</option>
                    {scenario.eventSeries.filter(series => series.type === 'InvestEventSeries' && !series.specifications.isGlidePath && series.specifications.fixedPercentages.length===2).map((series) => (
                      <option key={series._id} value={series._id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="label-input-row">
                  <div className="form-label">Lower Bound:</div>
                  <input
                    type="number"
                    name="investPercentage2.lowerBound"
                    value={explorationParameters.investPercentage2.lowerBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Upper Bound:</div>
                  <input
                    type="number"
                    name="investPercentage2.upperBound"
                    value={explorationParameters.investPercentage2.upperBound}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                <div className="label-input-row">
                  <div className="form-label">Step:</div>
                  <input
                    type="number"
                    name="investPercentage2.step"
                    value={explorationParameters.investPercentage2.step}
                    onChange={handleExplorationChange}
                    className="input-field"
                    required
                  />
                </div>
                </div>
              )}
            </div>
            <button type="submit" className="button primary submit">
              Explore
            </button>
          </form>
        </div>
      )}
      {activeSection === "runSimulations" && (
        <div className="form-container">
          <h2>Running Simulations...</h2>
          <div className="progress-info">
            <p>Parameter Set: {currentParamSet} of {totalParameterSets}</p>
            <p>Simulation: {currentSimInSet} of {numSimulations}</p>
            <p>Overall Progress: {simulationCount} of {totalParameterSets * numSimulations}</p>
            <p>Estimated completion: {Math.round((simulationCount / (totalParameterSets * numSimulations)) * 100)}%</p>
          </div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar" 
              style={{width: `${(simulationCount / (totalParameterSets * numSimulations)) * 100}%`}}
            ></div>
          </div>
        </div>
      )}
      {activeSection === "charts" && simulationOutput && scenario && (
          <GenerateChart
            props={{
              numSimulations: numSimulations,
              simulationOutput,
              financialGoal: scenario.financialGoal
            }}
          />
        )}
      {activeSection === "1d" && <Generate1D props={{numSimulations, simulationOutput, simulationParams: minParameters, financialGoal: scenario.financialGoal}}/>}
      {activeSection === "2d" && <Generate2D props={{numSimulations, simulationOutput, simulationParams: minParameters, financialGoal: scenario.financialGoal}}/>}
    </div>
  );
}