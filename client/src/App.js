import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import HomePage from "./components/HomePage";
import Login from "./components/Login";
import Profile from "./components/Profile";
import Register from "./components/Register";
import Settings from "./components/Settings";
import InvestmentType from "./components/InvestmentType";
import ScenarioDashboard from "./components/ScenarioDashboard";
import Scenario from "./components/Scenario";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./stylesheets/App.css";
import Sidebar from "./components/Sidebar";
import UpdateScenario from "./components/UpdateScenario";
import GenerateReport from "./components/GenerateReport";
import { UserProvider } from "./UserContext";

const App = () => {
  const googleClientID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
  if (!googleClientID) {
    throw new Error("REACT_APP_GOOGLE_CLIENT_ID environment variable not set");
  }

  return (
    <UserProvider>
      <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
      <Router>
        <Sidebar />
        <div className="App">
          <h1>Lifetime Financial Planner</h1>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/register" element={<Register />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/scenario" element={<Scenario />} />
            <Route path="/investmenttype" element={<InvestmentType />} />
            <Route path="/scenariodashboard" element={<ScenarioDashboard />} />
            <Route path="/updatescenario/:id" element={<UpdateScenario />} />
            <Route path="/report/:id" element={<GenerateReport />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </div>
      </Router>
      </GoogleOAuthProvider>
    </UserProvider>
  );
};

export default App;
