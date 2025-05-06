import React, {useState} from "react";
import "../stylesheets/Chart.css";

export default function Generate2D( {props} ) {
  const [activeSection, setActiveSection] = useState("selectChartType");
  const [selectedCharts, setSelectedCharts] = useState({
    successSurface: false,
    investmentsSurface: false,
    successContour: false,
    investmentsContour: false,
  });
  const simulationOutput = props.simulationOutput;
  const numSimulations = props.numSimulations;
  const simulationParams = props.minParameters;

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
    </div>
  );
}