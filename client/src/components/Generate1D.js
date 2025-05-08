import React, {useState} from "react";
import "../stylesheets/Chart.css";

import VsTime from "./Charts/1D/VsTime";
import VsParameter from "./Charts/1D/VsParameter";

export default function Generate1D( {props} ) {
  const [activeSection, setActiveSection] = useState("selectChartType");
  const [selectedCharts, setSelectedCharts] = useState({
    successVsTime: false,
    investmentsVsTime: false,
    successVsParam: false,
    investmentsVsParam: false,
  });
  const {financialGoal, simulationOutput, numSimulations, simulationParams} = props;
  let parameterDisplayName = Object.keys(simulationParams)[0] === "rothConversionOpt" ? "Roth Conversion Optimizer" : Object.values(simulationParams)[0].seriesName;
  if (Object.keys(simulationParams)[0] === "eventSeries1" || Object.keys(simulationParams)[0] === "eventSeries2") {
    parameterDisplayName += Object.values(simulationParams)[0].startYear ? " Start Year" : " Duration";
  }

  const handleSelectedCharts = (event) => {
    const { name, value, type, checked } = event.target;
    setSelectedCharts(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  
  const handleGenerateSelectedCharts = () => {
    console.log("Generating selected charts:", selectedCharts);
    setActiveSection("showCharts");
  };

  console.log(simulationParams)

  return (
    <div>
      {activeSection === "selectChartType" && (
        <div className="form-container">
          <h2>Select Charts to Generate: 1D Explorer</h2>
          <p>Total Simulations Run: {numSimulations}</p>
          <div className="chart-section">
          <h3>Multi-Line Chart</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="successVsTime" 
              checked={selectedCharts.successVsTime} 
              onChange={handleSelectedCharts} 
            />
            Probability of Success Over Time
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="investmentsVsTime" 
              checked={selectedCharts.investmentsVsTime} 
              onChange={handleSelectedCharts} 
            />
            Investments Over Time
          </label>
        </div>

        <div className="chart-section">
          <h3>Line Chart</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="successVsParam" 
              checked={selectedCharts.successVsParam} 
              onChange={handleSelectedCharts}
              disabled={Object.keys(simulationParams)[0] === "rothConversionOpt"}
            />
            Probability of Success vs. Parameter
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="investmentsVsParam" 
              checked={selectedCharts.investmentsVsParam} 
              onChange={handleSelectedCharts}
              disabled={Object.keys(simulationParams)[0] === "rothConversionOpt"}
            />
            Investments vs. Parameter
          </label>
        </div>

        <button 
          type="button" 
          onClick={handleGenerateSelectedCharts} 
          className="button primary submit"
          disabled={Object.values(selectedCharts).every(v => !v)} 
        >
          Generate Selected Charts
        </button>
        </div>
      )}
      {
        activeSection === "showCharts" && (
          <div>
            {selectedCharts.successVsTime && <VsTime props={{simulationOutput, financialGoal, quantityType: "probabilityOfSuccess", parameterDisplayName}} />}
            {selectedCharts.investmentsVsTime && <VsTime props={{simulationOutput, financialGoal, quantityType: "medianInvestments", parameterDisplayName}} />}
            {selectedCharts.successVsParam && <VsParameter props={{simulationOutput, financialGoal, quantityType: "probabilityOfSuccess", parameterDisplayName}} />}
            {selectedCharts.investmentsVsParam && <VsParameter props={{simulationOutput, financialGoal, quantityType: "medianInvestments", parameterDisplayName}} />}
          </div>
        )
      }
    </div>
  );
}