import React, { useState } from "react";
import "../stylesheets/DistributionSelector.css";

export function validateDistributionState(
  state,
  message,
  min = -10000000,
  max = 10000000
) {
  let isInputValid = false;
  if (state.type === "Fixed Value") {
    isInputValid =
      !isNaN(state.fixedValue) &&
      state.fixedValue >= min &&
      state.fixedValue <= max;
  } else if (state.type === "Uniform Distribution") {
    isInputValid =
      !isNaN(state.uniformStart) &&
      !isNaN(state.uniformEnd) &&
      state.uniformStart >= min &&
      state.uniformEnd <= max &&
      state.uniformStart < state.uniformEnd;
  } else if (state.type === "Normal Distribution") {
    isInputValid =
      !isNaN(state.normalMean) &&
      !isNaN(state.normalStdDev) &&
      state.normalStdDev > 0 &&
      state.normalMean - 2 * state.normalStdDev >= min &&
      state.normalMean + 2 * state.normalStdDev <= max;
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
  const [normalStdDev, setNormalStdDev] = useState(1);

  return {
    setType,
    setFixedValue,
    setUniformStart,
    setUniformEnd,
    setNormalMean,
    setNormalStdDev,
    type,
    fixedValue,
    uniformStart,
    uniformEnd,
    normalMean,
    normalStdDev,
  };
}

export function distributionStateToObject(state) {
  if (state.type === "Fixed Value") {
    return {
      type: "fixed",
      value: state.fixedValue,
    };
  } else if (state.type === "Normal Distribution") {
    return {
      type: "normal",
      mean: state.normalMean,
      stdev: state.normalStdDev,
    };
  } else if (state.type === "Uniform Distribution") {
    return {
      type: "uniform",
      lower: state.uniformStart,
      upper: state.uniformEnd,
    };
  }
}

export function resetDistributionState(state) {
  state.setType("Fixed Value");
  state.setFixedValue(0);
  state.setUniformStart(0);
  state.setUniformEnd(1);
  state.setNormalMean(0);
  state.setNormalStdDev(1);
}

export default function DistributionSelector({ state, props }) {
  return (
    <div className="distribution-selector">
      <div className="distribution-selector-container">
        <select
          value={state.type}
          onChange={(e) => {
            state.setType(e.target.value);
          }}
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
            onChange={(e) => state.setFixedValue(Number(e.target.value))}
            className="distribution-selector-control"
            type="number"
          />
        )}

        {state.type === "Normal Distribution" && (
          <div className="distribution-selector-inputs">
            <input
              placeholder="Mean"
              value={state.normalMean}
              onChange={(e) => state.setNormalMean(Number(e.target.value))}
              className="distribution-selector-control"
              type="number"
            />
            <input
              placeholder="Standard Deviation"
              value={state.normalStdDev}
              onChange={(e) => state.setNormalStdDev(Number(e.target.value))}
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
              onChange={(e) => state.setUniformStart(Number(e.target.value))}
              className="distribution-selector-control"
              type="number"
            />
            <input
              placeholder="End"
              value={state.uniformEnd}
              onChange={(e) => state.setUniformEnd(Number(e.target.value))}
              className="distribution-selector-control"
              type="number"
            />
          </div>
        )}
      </div>
    </div>
  );
}
