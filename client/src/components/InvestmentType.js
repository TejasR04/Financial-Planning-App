import React, {useState, useRef} from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function CreateInvestmentType() {
    const navigate = useNavigate()
    const [fixedAnnualReturn, setFixedAnnualReturn] = useState(false);
    const [fixedAnnualIncome, setFixedAnnualIncome] = useState(false);

    const nameRef = useRef(null);
    const descriptionRef = useRef(null);
    const expenseRatioRef = useRef(null);
    const annualIncomeRef = useRef(null);
    const annualReturnRef = useRef(null);
    const taxabilityRef = useRef(null);

    const handleInvestmentType = async () => {
        let investmentType = null;
        const response = await axios.post("http://localhost:8000/test/InvestmentType", {
            name: nameRef.current.value,
            description: descriptionRef.current.value,
            expenseRatio: parseFloat(expenseRatioRef.current.value),
            expectedAnnualIncome: annualIncomeRef.current.value,
            expectedAnnualReturn: annualReturnRef.current.value,
            taxability: taxabilityRef.current.value === "Taxable",
        });
        investmentType = response.data;
        print(investmentType);
        // navigate('./investment');
    };

    return (
        <div className = "form-container" style = {{width: "550px", height: "auto", display: "flex", flexDirection: "column", justifyContent: "flex-start", gap: "12px", padding: "16px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", margin: "0 auto"}}> 
            <h2> Investment Type </h2>
            <input placeholder = "Name" ref = {nameRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/>
            <input placeholder = "Description" ref = {descriptionRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
            <input placeholder = "Expense Ratio" ref = {expenseRatioRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/>
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Income </div>
            
            <div style={{ display: "flex", gap: "12px"}}>
                <select onChange={(e) => setFixedAnnualIncome (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                    <option> Normal distribution amount </option>
                    <option> Normal distribution percentage </option>
                    <option> Fixed amount </option>
                    <option> Fixed percentage </option>
                </select>
                {fixedAnnualIncome && (
                    <input placeholder = "Amount/Percentage" ref = {annualIncomeRef} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
                )}
            </div>
            
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Return </div>
            <div style={{ display: "flex", gap: "12px"}}>
                <select onChange={(e) => setFixedAnnualReturn (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                    <option> Normal distribution amount </option>
                    <option> Normal distribution percentage </option>
                    <option> Fixed amount </option>
                    <option> Fixed percentage </option>
                </select>
                {fixedAnnualReturn && (
                    <input placeholder = "Amount/Percentage" ref = {annualReturnRef} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
                )}
            </div>

            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Taxability </div>
            <select ref = {taxabilityRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                <option> Tax Exempt </option>
                <option> Taxable </option>
            </select>
            <button style = {{border: "none", backgroundColor: "#93c5fd", borderRadius: "8px", cursor: "pointer", marginTop: "12px", transition: "background-color 0.2s ease, transform 0.1s ease",}} onClick = {handleInvestmentType}> Create Investment Type </button>
        </div>
    )
}