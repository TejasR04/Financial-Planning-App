import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const ScenarioDashboard = () => {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchScenarios = async () => {
      try {
        const response = await axios.get("http://localhost:8000/test/Scenario");
        setScenarios(response.data);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching scenarios:", error);
        setLoading(false);
      }
    };

    fetchScenarios();
  }, []);

  const handleRunSimulation = async (scenarioId) => {
    setSimulating(scenarioId); // Indicate simulation start
    console.log(`--- Starting Simulation for Scenario: ${scenarioId} ---`);
    try {
      const response = await axios.post(
        `http://localhost:8000/api/scenario/${scenarioId}/simulate`
      );
      console.log(`--- Simulation Results for Scenario: ${scenarioId} ---`);
      console.log("Yearly Outputs:", response.data);
      // Log key metrics from the results
      response.data.forEach((yearOutput) => {
        console.log(
          `Year ${
            yearOutput.year
          }: Total Assets = ${yearOutput.totalAssets?.toFixed(
            2
          )}, Income = ${yearOutput.currYearIncome?.toFixed(
            2
          )}, SS = ${yearOutput.currYearSS?.toFixed(
            2
          )}, Gains = ${yearOutput.currYearGains?.toFixed(2)}`
        );
        // You can add more detailed logging here if needed
      });
      alert(
        `Simulation for scenario ${scenarioId} completed! Check the console for detailed logs.`
      );
    } catch (error) {
      console.error(
        `Error running simulation for scenario ${scenarioId}:`,
        error
      );
      alert(
        `Failed to run simulation: ${
          error.response?.data?.message || error.message
        }`
      );
    } finally {
      setSimulating(null); // Indicate simulation end
    }
  };

  const handleImportYaml = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post(
        "http://localhost:8000/api/scenario/import",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      alert("Scenario imported successfully!");
      // Optionally, navigate or refresh scenarios
      navigate("/scenariodashboard");
    } catch (error) {
      alert(
        "Failed to import scenario: " + error.response?.data?.error ||
          error.message
      );
    }
  };

  const handleExportYaml = async (scenarioId) => {
    try {
      const response = await axios.get(
        `http://localhost:8000/api/scenario/${scenarioId}/export`,
        { responseType: "blob" }
      );
      // Download the YAML file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "scenario.yaml");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert(
        "Failed to export scenario: " + error.response?.data?.error ||
          error.message
      );
    }
  };

  if (loading) return <p>Loading scenarios...</p>;

  return (
    <div>
      <h2>Your Financial Scenarios</h2>
      {scenarios.length === 0 ? (
        <p>No scenarios yet. Create your first scenario!</p>
      ) : (
        <div className="scenarios-list">
          {scenarios.map((scenario) => (
            <div key={scenario._id} className="scenario-card">
              <h3>{scenario.name}</h3>
              <p>Financial Goal: ${scenario.financialGoal}</p>
              <p>State: {scenario.residenceState}</p>
              <button
                onClick={() => navigate(`/updatescenario/${scenario._id}`)}
                className="button primary"
              >
                Edit Scenario
              </button>
              <button
                onClick={() => handleRunSimulation(scenario._id)}
                className="button action" // Changed class for styling
                disabled={simulating === scenario._id} // Disable while simulating
              >
                {simulating === scenario._id
                  ? "Simulating..."
                  : "Run Simulation"}
              </button>
            </div>
          ))}
        </div>
      )}
      <button
        onClick={() => navigate("/scenario")}
        className="button secondary"
      >
        Create New Scenario
      </button>
      <div style={{ marginTop: "20px" }}>
        <label htmlFor="import-yaml" className="form-label">
          Import Scenario from YAML
        </label>
        <input
          type="file"
          id="import-yaml"
          accept=".yaml,.yml"
          onChange={handleImportYaml}
          className="input-field"
        />
      </div>
      <button
        type="button"
        onClick={() => handleExportYaml(currentScenarioId)}
        className="button secondary"
      >
        Export Scenario as YAML
      </button>
    </div>
  );
};

export default ScenarioDashboard;
