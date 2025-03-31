import React, {useState} from 'react';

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
        <div>
            <div style={{ display: "flex", gap: "12px" }}>
                <select value={state.type} onChange = {(e) => state.setType(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}> 
                    <option> Uniform Distribution </option>
                    <option> Normal Distribution </option>
                    <option> Fixed Value </option>
                </select>
                {state.type === "Fixed Value" && (
                    <input placeholder = "Value" onChange = {(e) => state.setFixedValue(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                )}
                {state.type === "Normal Distribution" && (
                    <div>
                        <input placeholder = "Mean" onChange = {(e) => state.setNormalMean(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                        <input placeholder = "Variance" onChange = {(e) => state.setNormalVariance(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                    </div>
                )}
                {state.type === "Uniform Distribution" && (
                    <div>
                        <input placeholder = "Start" onChange = {(e) => state.setUniformStart(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                        <input placeholder = "End" onChange = {(e) => state.setUniformEnd(e.target.value)} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                    </div>
                )}
            </div>
        </div>
    )
}