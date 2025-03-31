import React, {useState} from 'react';
import '../stylesheets/DistributionSelector.css';

export function createDistributionState() {
    const [type, setType] = useState("Fixed Value");
    const [fixedValue, setFixedValue] = useState(0);
    const [uniformStart, setUniformStart] = useState(0);
    const [uniformEnd, setUniformEnd] = useState(1);
    const [normalMean, setNormalMean] = useState(0);
    const [normalVariance, setNormalVariance] = useState(1);
    
    return {setType, setFixedValue, setUniformStart, setUniformEnd, setNormalMean, setNormalVariance, type, fixedValue, uniformStart, uniformEnd, normalMean, normalVariance};
}

export default function DistributionSelector({state}) {
    return (
        <div className="distribution-selector">
            <div className="distribution-selector-container">
                <select 
                    value={state.type} 
                    onChange={(e) => state.setType(e.target.value)}
                    className="distribution-selector-control"> 
                    <option>Uniform Distribution</option>
                    <option>Normal Distribution</option>
                    <option>Fixed Value</option>
                </select>
                
                {state.type === "Fixed Value" && (
                    <input 
                        placeholder="Value" 
                        onChange={(e) => state.setFixedValue(e.target.value)}
                        className="distribution-selector-control" />
                )}
                
                {state.type === "Normal Distribution" && (
                    <div className="distribution-selector-inputs">
                        <input 
                            placeholder="Mean" 
                            onChange={(e) => state.setNormalMean(e.target.value)}
                            className="distribution-selector-control" />
                        <input 
                            placeholder="Variance" 
                            onChange={(e) => state.setNormalVariance(e.target.value)}
                            className="distribution-selector-control" />
                    </div>
                )}
                
                {state.type === "Uniform Distribution" && (
                    <div className="distribution-selector-inputs">
                        <input 
                            placeholder="Start" 
                            onChange={(e) => state.setUniformStart(e.target.value)}
                            className="distribution-selector-control" />
                        <input 
                            placeholder="End" 
                            onChange={(e) => state.setUniformEnd(e.target.value)}
                            className="distribution-selector-control" />
                    </div>
                )}
            </div>
        </div>
    );
}