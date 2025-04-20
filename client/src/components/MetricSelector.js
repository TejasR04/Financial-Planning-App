import React, { useState } from "react";
import "../stylesheets/MetricSelector.css";

export default function MetricSelector({fixed, setFixed}) {
    return (
    <div className="radio-group">
        <label className="radio-container">
          <input 
            type="radio" 
            checked={!fixed} 
            onChange={() => setFixed(false)} 
          />
          <span className="radio-label">Percentage</span>
        </label>
        <label className="radio-container">
          <input 
            type="radio" 
            checked={fixed} 
            onChange={() => setFixed(true)} 
          />
          <span className="radio-label">Fixed Amount</span>
        </label>
    </div>
    );
}