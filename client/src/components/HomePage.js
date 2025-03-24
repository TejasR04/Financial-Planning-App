import React from 'react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
  const navigate = useNavigate();

  const handleCreateScenario = () => {
    navigate('/scenario');
  }

  return (
    <div>
      <button onClick = {handleCreateScenario}> Create Scenario </button>
    </div>
  );
};

export default HomePage;
