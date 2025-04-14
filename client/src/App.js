import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import HomePage from './components/HomePage';
import Login from './components/Login';
import Profile from './components/Profile';
import Register from './components/Register';
import Settings from './components/Settings';
import Investment from './components/Investment';
import InvestmentType from './components/InvestmentType';
import ScenarioDashboard from './components/ScenarioDashboard';
import Scenario from './components/Scenario';
import Simulation from './components/Simulation';
import { GoogleOAuthProvider } from '@react-oauth/google'; 
import './stylesheets/App.css';
import Sidebar from './components/Sidebar';
import UpdateScenario from './components/UpdateScenario';
const App = () => {
  const googleClientID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
  if (!googleClientID) {
    throw new Error('REACT_APP_GOOGLE_CLIENT_ID environment variable not set');
  }
  
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
      <Router>
        <Sidebar />
        <div className="App">
          <h1>Lifetime Financial Planner</h1>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/home" element={<HomePage />}/>
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/register" element={<Register />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/scenario" element = {<Scenario />} />
            <Route path="/investmenttype" element = {<InvestmentType />} />
            <Route path="/investment" element = {<Investment />} />
            <Route path="/scenariodashboard" element={<ScenarioDashboard />} />
            <Route path="/simulation" element={<Simulation/>}/>
            <Route path="/updatescenario/:id" element={<UpdateScenario />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </div>
      </Router>
    </GoogleOAuthProvider>
  );
};

export default App;
