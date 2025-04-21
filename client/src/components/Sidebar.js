import React from "react";
import { Link } from "react-router-dom";
import "../stylesheets/Sidebar.css"; // Import the CSS for the sidebar

const Sidebar = () => {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Lifetime Financial Planner</h2>
      </div>
      <ul className="sidebar-links">
        <li>
          <Link to="/homepage">Home</Link>
        </li>
        <li>
          <Link to="/profile">Profile</Link>
        </li>
        <li>
          <Link to="/login">Login</Link>
        </li>
        <li>
          <Link to="/settings">Settings</Link>
        </li>
        <li>
          <Link to="/scenariodashboard">Scenario Dashboard</Link>
        </li>
      </ul>
    </div>
  );
};

export default Sidebar;
