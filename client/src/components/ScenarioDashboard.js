import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const ScenarioDashboard = () => {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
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
    </div>
  );
};

export default ScenarioDashboard;
