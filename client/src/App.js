import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './components/HomePage'; 
import Login from './components/Login'; 
import Profile from './components/Profile'; 
import Register from './components/Register'; 
import Settings from './components/Settings';
import ScenarioDashboard from './components/ScenarioDashboard';

// Main App component that holds the routing logic
const App = () => {
  return (
    <Router>
      <div className="App">
        <h1>Lifetime Financial Planner</h1>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/register" element={<Register />} />
          <Route path="/settings" element={<Settings />} /> 
          <ROute path="/scenariodashboard" element={<ScenarioDashboard />} />
          <Route path="*" element={<HomePage />} /> 
          {/* Add more routes as necessary */}
        </Routes>
      </div>
    </Router>
  );
};

export default App;
