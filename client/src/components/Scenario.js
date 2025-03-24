import React, {useState, useRef} from 'react';
import { Link } from 'react-router-dom';

export default function CreateScenario() {
    const [isMarried, setIsMarried] = useState(false);
    const [userLifeExpectancy, setUserLifeExpectancy] = useState(false);
    const [spouseLifeExpectancy, setSpouseLifeExpectancy] = useState(false);
    const [fixedInflationAssumption, setFixedInflationAssumption] = useState(false);

    const nameRef = useRef(null);
    const birthYearRef = useRef(null);
    const spouseBirthYearRef = useRef(null);
    const financialGoalRef = useRef(null);
    const stateRef = useRef(null);

    const onSelectOptimizer = (event) => {

    }

    if (parseInt(financialGoalRef.current?.value) < 0) {
        alert("Financial goal cannot be less than 0");
    }

    return (
        <div className = "form-container" style = {{width: "650px", height: "auto", display: "flex", flexDirection: "column", justifyContent: "space-evenly", gap: "12px", padding: "16px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", margin: "0 auto"}}> 
            <input placeholder = "Name" ref = {nameRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <input placeholder = "Year of Birth" ref = {birthYearRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/> 
            <div>
                <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Life Expectancy </div>
                <div style={{ display: "flex", gap: "12px" }}>
                    <select onChange = {(e) => setUserLifeExpectancy(e.target.value === "Fixed Value")} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}> 
                        <option> Uniform Distribution </option>
                        <option> Normal Distribution </option>
                        <option> Fixed Value </option>
                    </select>
                    {userLifeExpectancy && (
                        <input placeholder = "Age" style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                    )}
                </div>
            </div>
            <div>
                <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Marital Status </div>
                <div style={{ display: "flex", gap: "12px", alignItems: "center"}}>
                    <select onChange = {(e) => {setIsMarried(e.target.value === "Married")}} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                        <option> Single </option>
                        <option> Married </option>
                    </select>
                    {isMarried && (
                        <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                            <input placeholder="Spouse's Year of Birth" ref={spouseBirthYearRef} style={{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                            <select onChange={(e) => setSpouseLifeExpectancy(e.target.value === "Fixed Value")} style={{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                                <option>Uniform Distribution</option>
                                <option>Normal Distribution</option>
                                <option>Fixed Value</option>
                            </select>

                            {spouseLifeExpectancy && (
                                <input placeholder="Age" style={{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                            )}
                        </div>
                    )}
                </div>
            </div>
            <div>
                <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Roth Conversion Optimizer </div>
                <select onChange = {onSelectOptimizer} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                    <option> Enabled </option>
                    <option> Disabled </option>
                </select>
            </div>

            <div>
                <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Inflation Assumption </div>
                <div style={{ display: "flex", gap: "12px", alignItems: "center"}}>
                    <select onChange={(e) => setFixedInflationAssumption(e.target.value === "Fixed Percentage")} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                        <option> Uniform Distribution </option>
                        <option> Normal Distribution </option>
                        <option> Fixed Percentage </option>
                    </select>
                    {fixedInflationAssumption && (
                        <input placeholder="Percentage" style={{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
                    )}
                </div>
            </div>
            <input placeholder = "Limit on Contributions to After Tax Accounts" style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <input placeholder = "Financial Goal" type = "number" ref = {financialGoalRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <input placeholder = "State of Residence" ref = {stateRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <button style = {{border: "none", backgroundColor: "#93c5fd", borderRadius: "8px", cursor: "pointer", marginTop: "12px", transition: "background-color 0.2s ease, transform 0.1s ease",}}> Create Scenario </button>
        </div>
    )
}