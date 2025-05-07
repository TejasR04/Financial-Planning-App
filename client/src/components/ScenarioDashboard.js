import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../UserContext";
import axios from "axios";

const ScenarioDashboard = () => {
  const { user, scenarios, setScenarios } = useUser();
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchScenarios = async () => {
      try {
        setLoading(true);
        
        if (user && user.email) {
          // Logged in user - fetch their scenarios
          const cleanUserEmail = user.email.trim().toLowerCase();
          console.log("Fetching scenarios for:", cleanUserEmail); 
          const response = await axios.get(`http://localhost:8000/test/Scenario?userEmail=${encodeURIComponent(cleanUserEmail)}`);
          setScenarios(response.data);
        } else {
          // Guest user - fetch scenarios with empty owner
          console.log("Fetching guest scenarios");
          const response = await axios.get(`http://localhost:8000/test/Scenario?guest=true`);
          setScenarios(response.data);
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Error fetching scenarios:", error);
        setLoading(false);
      }
    };
  
    fetchScenarios();
  }, [user, setScenarios]);

  const handleRunSimulation = async (scenarioId) => {
    setSimulating(scenarioId); // Indicate simulation start
    console.log(`--- Starting Simulation for Scenario: ${scenarioId} ---`);
    try {
      const response = await axios.post(`http://localhost:8000/api/scenario/${scenarioId}/simulate`);
      console.log(`--- Simulation Results for Scenario: ${scenarioId} ---`);
      console.log("Yearly Outputs:", response.data);
      let simulationOutput = response.data[0];

      // ===== VALUES FOR CHARTS =====
      const totalIncome = simulationOutput.reduce((sum, yearOutput) => sum + (yearOutput.currYearIncome || 0), 0);
      console.log("total income: ", totalIncome);
      const totalInvestments = simulationOutput[simulationOutput.length-1].totalInvestments
      console.log("total investments: ", totalInvestments);
      const totalExpenses = simulationOutput.reduce((sum, yearOutput) => sum + Number((yearOutput.totalExpenses || 0)), 0);
      console.log("total expenses: ", totalExpenses);
      const totalDiscretionaryExpenses = simulationOutput.reduce((sum, yearOutput) => sum + Number((yearOutput.totalDiscretionaryExpenses || 0)), 0);
      console.log("total discretionary expenses: ", totalDiscretionaryExpenses);
      const percentage = totalDiscretionaryExpenses/totalExpenses;
      console.log("percentage: ", percentage);
      const totalEarlyWithdrawalTaxes = simulationOutput.reduce((sum, yearOutput) => sum + Number((yearOutput.earlyWithdrawalTaxes || 0)), 0);
      console.log("total early withdrawal: ", totalEarlyWithdrawalTaxes);

      // ===== VALUES FOR CHARTS END =====


      const formatNum = (n) => (typeof n === "number" ? n.toFixed(2) : "N/A");

      // Log key metrics from the results
      simulationOutput.forEach((yearOutput) => {
        console.log(
          `Year ${yearOutput.year}: Total Assets = ${formatNum(yearOutput.totalInvestments)},
          Total Income = ${formatNum(yearOutput.totalIncome)}`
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

    if (user && user.email) {
      const cleanUserEmail = user.email.trim().toLowerCase();
      formData.append("userEmail", cleanUserEmail);
    }

    try {
      const response = await axios.post(
        "http://localhost:8000/api/scenario/import",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      alert("Scenario imported successfully!");
      // refresh
      window.location.reload();
    } catch (error) {
      alert(
        "Failed to import scenario: " + error.response?.data?.error ||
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
          {scenarios.map((scenario) => {
          // Move permission checks inside the map function that renders
          const isEditable = user && (
            (scenario.owner?.trim().toLowerCase() === user.email?.trim().toLowerCase()) || 
            (scenario.writeAccess && 
             scenario.writeAccess.map(e => e.trim().toLowerCase()).includes(user.email?.trim().toLowerCase()))
          );
          
          return (
            <div key={scenario._id} className="scenario-card">
              <h3>{scenario.name}</h3>
              <p>Financial Goal: ${scenario.financialGoal}</p>
              <p>State: {scenario.residenceState}</p>
              <button
                onClick={() => navigate(`/updatescenario/${scenario._id}`)}
                className={`button ${isEditable ? 'primary' : 'disabled'}`}
                disabled={!isEditable}
                title={!isEditable ? "You only have read access to this scenario" : ""}
              >
                Edit Scenario
              </button>
              <button
                onClick={() => handleRunSimulation(scenario._id)}
                className="button action"
                disabled={simulating === scenario._id}
              >
                {simulating === scenario._id ? "Simulating..." : "Run Simulation"}
              </button>
              <button
                onClick={() => navigate(`/report/${scenario._id}`)}
                className="button action"
              >
                Generate Report
              </button>
            </div>
          );
        })}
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
    </div>
  );
};

export default ScenarioDashboard;
