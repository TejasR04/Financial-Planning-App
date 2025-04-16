import React, { useState } from "react";
import "../stylesheets/DistributionSelector.css";

export function validateDistributionState(state, min, max, message) {
    let isInputValid = false;
    if (state.type === "Fixed Value") {
        isInputValid = !isNaN(state.fixedValue) 
            && state.fixedValue >= min && state.fixedValue <= max;
    } else if (state.type === "Uniform Distribution") {
        isInputValid = !isNaN(state.uniformStart) && !isNaN(state.uniformEnd) 
            && state.uniformStart >= min && state.uniformEnd <= max 
            && state.uniformStart < state.uniformEnd;
    } else if (state.type === "Normal Distribution") {
        isInputValid = !isNaN(state.normalMean) && !isNaN(state.normalStdDev) 
            && state.normalStdDev > 0 
            && (state.normalMean - 2*state.normalStdDev) >= min
            && (state.normalMean + 2*state.normalStdDev) <= max;
    }
    if (!isInputValid) {
        alert(message);
    }
    return isInputValid;
}

export function createDistributionState() {
  const [type, setType] = useState("Fixed Value");
  const [fixedValue, setFixedValue] = useState(0);
  const [uniformStart, setUniformStart] = useState(0);
  const [uniformEnd, setUniformEnd] = useState(1);
  const [normalMean, setNormalMean] = useState(0);
  const [normalVariance, setNormalVariance] = useState(1);

  return {
    setType,
    setFixedValue,
    setUniformStart,
    setUniformEnd,
    setNormalMean,
    setNormalVariance,
    type,
    fixedValue,
    uniformStart,
    uniformEnd,
    normalMean,
    normalVariance,
  };
}

export default function DistributionSelector({ state, props }) {
  return (
    <div className="distribution-selector">
      <div className="distribution-selector-container">
        <select
          value={state.type}
          onChange={(e) => {state.setType(e.target.value);}}
          className="distribution-selector-control"
        >
          <option>Uniform Distribution</option>
          <option>Normal Distribution</option>
          <option>Fixed Value</option>
        </select>

        {state.type === "Fixed Value" && (
          <input
            placeholder="Value"
            value={state.fixedValue}
            onChange={(e) => state.setFixedValue(e.target.value)}
            className="distribution-selector-control"
            type="number"
          />
        )}

        {state.type === "Normal Distribution" && (
          <div className="distribution-selector-inputs">
            <input
              placeholder="Mean"
              value={state.normalMean}
              onChange={(e) => state.setNormalMean(e.target.value)}
              className="distribution-selector-control"
              type="number"
            />
            <input
              placeholder="Variance"
              value={state.normalVariance}
              onChange={(e) => state.setNormalVariance(e.target.value)}
              className="distribution-selector-control"
              type="number"
            />
          </div>
        )}

        {state.type === "Uniform Distribution" && (
          <div className="distribution-selector-inputs">
            <input
              placeholder="Start"
              value={state.uniformStart}
              onChange={(e) => state.setUniformStart(e.target.value)}
              className="distribution-selector-control"
              type="number"
            />
            <input
              placeholder="End"
              value={state.uniformEnd}
              onChange={(e) => state.setUniformEnd(e.target.value)}
              className="distribution-selector-control"
              type="number"
            />
          </div>
        )}
      </div>
    </div>
  );
}
