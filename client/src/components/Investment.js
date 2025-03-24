import React, {useState, useRef} from 'react';
import { Link } from 'react-router-dom';

export default function CreateInvestment() {
    const [fixedAnnualReturn, setFixedAnnualReturn] = useState(false);
    const [fixedAnnualIncome, setFixedAnnualIncome] = useState(false);


    const nameRef = useRef(null);
    const descriptionRef = useRef(null);
    const valueRef = useRef(null);
    const expenseRatioRef = useRef(null);

    return (
        <div className = "form-container" style = {{width: "550px", height: "auto", display: "flex", flexDirection: "column", justifyContent: "space-evenly", gap: "12px", padding: "16px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", margin: "0 auto"}}> 
            <input placeholder = "Name" ref = {nameRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/>
            <input placeholder = "Description" ref = {descriptionRef} style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
            <input placeholder = "Expense Ratio" ref = {expenseRatioRef} type = "number" style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/>
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Income </div>
            
            <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <select onChange={(e) => setFixedAnnualIncome (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                    <option> Normal distribution amount </option>
                    <option> Normal distribution percentage </option>
                    <option> Fixed amount </option>
                    <option> Fixed percentage </option>
                </select>
                {fixedAnnualIncome && (
                    <input placeholder = "Amount/Percentage" style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
                )}
            </div>
            
            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Expected Annual Return </div>
            <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <select onChange={(e) => setFixedAnnualReturn (e.target.value === "Fixed amount" || e.target.value === "Fixed percentage")} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                    <option> Normal distribution amount </option>
                    <option> Normal distribution percentage </option>
                    <option> Fixed amount </option>
                    <option> Fixed percentage </option>
                </select>
                {fixedAnnualReturn && (
                    <input placeholder = "Amount/Percentage" style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}/> 
                )}
            </div>

            <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Taxability </div>
            <select style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                <option> Tax Exempt </option>
                <option> Taxable </option>
            </select>

            {/* <div style = {{fontSize: "16px", fontWeight: "500", marginBottom: "6px", color: "#333", display: "block"}}> Tax Status </div>
            <select style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px", style: "inline-block"}}>
                <option> Non Retirement </option>
                <option> Pre Tax Retirement </option>
                <option> After Tax Retirement </option>
            </select> */}
            

            <button style = {{border: "none", backgroundColor: "#93c5fd", borderRadius: "8px", cursor: "pointer", marginTop: "12px", transition: "background-color 0.2s ease, transform 0.1s ease",}}> Create Investment </button>
        </div>
    )
}