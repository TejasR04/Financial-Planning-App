import React, {useState, useRef} from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function CreateInvestmentType() {
    const navigate = useNavigate()
    const [fixedAnnualReturn, setFixedAnnualReturn] = useState(false);
    const [fixedAnnualIncome, setFixedAnnualIncome] = useState(false);
    const [incomeType, setIncomeType] = useState("fixed");
    const [returnType, setReturnType] = useState("fixed");

    const nameRef = useRef(null);
    const descriptionRef = useRef(null);
    const expenseRatioRef = useRef(null);
    const annualIncomeRef = useRef(null);
    // const annualReturnRef = useRef(null);
    const taxabilityRef = useRef(null);

    const incomeValueRef = useRef();
    const incomeMeanRef = useRef();
    const incomeStdevRef = useRef();
    const incomeLowerRef = useRef();
    const incomeUpperRef = useRef();

    const returnValueRef = useRef();
    const returnMeanRef = useRef();
    const returnStdevRef = useRef();
    const returnLowerRef = useRef();
    const returnUpperRef = useRef();


    const handleInvestmentType = async () => {
        let expectedAnnualIncome = {};

        if (incomeType === "fixed") {
            expectedAnnualIncome = {
                value: {
                    type: "fixed",
                    value: parseFloat(incomeValueRef.current.value),
                },
                metric: "percent"
            };
        } else if (incomeType === "normal") {
            expectedAnnualIncome = {
                value: {
                    type: "normal",
                    mean: parseFloat(incomeMeanRef.current.value),
                    stdev: parseFloat(incomeStdevRef.current.value),
                },
                metric: "percent"
            };
        } else if (incomeType === "uniform") {
            expectedAnnualIncome = {
                value: {
                    type: "uniform",
                    lower: parseFloat(incomeLowerRef.current.value),
                    upper: parseFloat(incomeUpperRef.current.value),
                },
                metric: "percent"
            };
        }

        let expectedAnnualReturn = {};
        if (returnType === "fixed") {
            expectedAnnualReturn = {
                value: {
                    type: "fixed",
                    value: parseFloat(returnValueRef.current.value),
                },
                metric: "percent"
            };
        } else if (returnType === "normal") {
            expectedAnnualReturn = {
                value: {
                    type: "normal",
                    mean: parseFloat(returnMeanRef.current.value),
                    stdev: parseFloat(returnStdevRef.current.value),
                },
                metric: "percent"
            };
        } else if (returnType === "uniform") {
            expectedAnnualReturn = {
                value: {
                    type: "uniform",
                    lower: parseFloat(returnLowerRef.current.value),
                    upper: parseFloat(returnUpperRef.current.value),
                },
                metric: "percent"
            };
        }

        try {
            if (!nameRef.current.value || !descriptionRef.current.value || 
                !expenseRatioRef.current.value || 
                (fixedAnnualIncome && !annualIncomeRef.current.value) || 
                (fixedAnnualReturn && !annualReturnRef.current.value)) {
                alert("Please fill in all required fields");
                return;
            }

            let investmentType = null;
            console.log("Test");
            const response = await axios.post("/test/InvestmentType", {
                name: nameRef.current.value,
                description: descriptionRef.current.value,
                expenseRatio: parseFloat(expenseRatioRef.current.value),
                expectedAnnualIncome,
                expectedAnnualReturn,
                taxability: taxabilityRef.current.value === "Taxable",
            });
            investmentType = response.data;
            navigate('./investment');
        } catch (error) {
            console.error("Error creating investment type:", error);
            alert("Failed to create investment type. Please try again.");
        }
    };

    return (
        <div className = "form-container" style = {{width: "550px", height: "auto", display: "flex", flexDirection: "column", justifyContent: "flex-start", gap: "12px", padding: "16px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", margin: "0 auto"}}> 
            <h2> Investment Type </h2>
            <input placeholder = "Name" ref = {nameRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <input placeholder = "Description" ref = {descriptionRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/> 
            <input placeholder = "Expense Ratio" ref = {expenseRatioRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Income </div>
            
            <div style={{ display: "flex", gap: "12px"}}>
                <select value = {incomeType} onChange={(e) => setFixedAnnualIncome (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                    <option value = "normal"> Normal distribution </option>
                    <option value = "uniform"> Uniform distribution </option>
                    <option value = "fixed"> Fixed Value </option>
                </select>

                {incomeType === "fixed" && (
                    <input ref={incomeValueRef} placeholder="Value" type="number" className="input-field" />
                )}
                {incomeType === "normal" && (
                    <>
                        <input ref={incomeMeanRef} placeholder="Mean" type="number" className="input-field" />
                        <input ref={incomeStdevRef} placeholder="Standard Deviation" type="number" className="input-field" />
                    </>
                )}
                {incomeType === "uniform" && (
                    <>
                        <input ref={incomeLowerRef} placeholder="Lower Bound" type="number" className="input-field" />
                        <input ref={incomeUpperRef} placeholder="Upper Bound" type="number" className="input-field" />
                    </>
                )}
            </div>
            
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Return </div>
            <div style={{ display: "flex", gap: "12px"}}>
                <select value = {returnType} onChange={(e) => setFixedAnnualReturn (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                    <option value = "normal"> Normal distribution </option>
                    <option value = "uniform"> Uniform distribution </option>
                    <option value = "fixed"> Fixed Value </option>
                </select>
                {returnType === "fixed" && (
                    <input ref={returnValueRef} placeholder="Value" type="number" className="input-field" />
                )}
                {returnType === "normal" && (
                    <>
                    <input ref={returnMeanRef} placeholder="Mean" type="number" className="input-field" />
                    <input ref={returnStdevRef} placeholder="Standard Deviation" type="number" className="input-field" />
                    </>
                )}
                {returnType === "uniform" && (
                    <>
                    <input ref={returnLowerRef} placeholder="Lower Bound" type="number" className="input-field" />
                    <input ref={returnUpperRef} placeholder="Upper Bound" type="number" className="input-field" />
                    </>
                )}
            </div>

            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Taxability </div>
            <select ref = {taxabilityRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                <option> Tax Exempt </option>
                <option> Taxable </option>
            </select>
            <button style = {{border: "none", backgroundColor: "#93c5fd", borderRadius: "8px", cursor: "pointer", marginTop: "12px", transition: "background-color 0.2s ease, transform 0.1s ease",}} onClick = {handleInvestmentType}> Create Investment Type </button>
        </div>
    )
}