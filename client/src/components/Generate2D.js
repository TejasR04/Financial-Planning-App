import React, { useState } from "react";
import "../stylesheets/Chart.css";
import SurfacePlot from "./Charts/2D/SurfacePlot";
import ContourPlot from "./Charts/2D/ContourPlot";

export default function Generate2D({ props }) {
  const [activeSection, setActiveSection] = useState("selectChartType");
  const [selectedCharts, setSelectedCharts] = useState({
    successSurface: false,
    investmentsSurface: false,
    successContour: false,
    investmentsContour: false,
  });
  const simulationOutput = props.simulationOutput;
  const numSimulations = props.numSimulations;
  const simulationParams = props.simulationParams;
  const financialGoal = props.financialGoal;

  const paramKeys = Object.keys(simulationParams || {});
  const paramNames = paramKeys.map((key) => {
    const param = simulationParams[key];
    let displayName = param?.seriesName || key;
    if (key.includes("eventSeries")) {
      displayName += param?.startYear ? " Start Year" : " Duration";
    }
    return displayName;
  });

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

  return (
    <div>
      {activeSection === "selectChartType" && (
        <div className="form-container">
          <h2>Select Charts to Generate: 2D Explorer</h2>
          <p>Total Simulations Run: {numSimulations}</p>
          <div className="chart-section">
          <h3>Surface Plot</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="successSurface" 
              checked={selectedCharts.successSurface} 
              onChange={handleSelectedCharts} 
            />
            Probability of Success Vs. Parameters
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="investmentsSurface" 
              checked={selectedCharts.investmentsSurface} 
              onChange={handleSelectedCharts} 
            />
            Investments Vs. Parameters
          </label>
        </div>

        <div className="chart-section">
          <h3>Contour Plot</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="successContour" 
              checked={selectedCharts.successContour} 
              onChange={handleSelectedCharts}
            />
            Probability of Success vs. Parameters
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="investmentsContour" 
              checked={selectedCharts.investmentsContour} 
              onChange={handleSelectedCharts}
            />
            Investments vs. Parameters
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

      {activeSection === "showCharts" && (
        <div>
          <h2>2D Parameter Exploration Results</h2>
          <p>Parameters: {paramNames.join(" vs. ")}</p>

          {selectedCharts.successSurface && (
            <div className="chart-container">
              <h3>Surface Plot: Probability of Success</h3>
              <SurfacePlot
                props={{
                  simulationOutput,
                  simulationParams,
                  quantityType: "probabilityOfSuccess",
                  parameterNames: paramNames,
                  financialGoal,
                }}
              />
            </div>
          )}

          {selectedCharts.investmentsSurface && (
            <div className="chart-container">
              <h3>Surface Plot: Median Investments</h3>
              <SurfacePlot
                props={{
                  simulationOutput,
                  simulationParams,
                  quantityType: "medianInvestments",
                  parameterNames: paramNames,
                  financialGoal,
                }}
              />
            </div>
          )}

          {selectedCharts.successContour && (
            <div className="chart-container">
              <h3>Contour Plot: Probability of Success</h3>
              <ContourPlot
                props={{
                  simulationOutput,
                  simulationParams,
                  quantityType: "probabilityOfSuccess",
                  parameterNames: paramNames,
                  financialGoal,
                }}
              />
            </div>
          )}

          {selectedCharts.investmentsContour && (
            <div className="chart-container">
              <h3>Contour Plot: Median Investments</h3>
              <ContourPlot
                props={{
                  simulationOutput,
                  simulationParams,
                  quantityType: "medianInvestments",
                  parameterNames: paramNames,
                  financialGoal,
                }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveSection("selectChartType")}
            className="button secondary"
          >
            Back to Chart Selection
          </button>
        </div>
      )}
    </div>
  );
}
