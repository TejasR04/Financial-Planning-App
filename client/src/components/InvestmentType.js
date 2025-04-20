import React, {useState, useRef} from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import "../stylesheets/Scenario.css";

import DistributionSelector, {
    createDistributionState,
    validateDistributionState,
    distributionStateToObject
    
} from "./DistributionSelector";
import MetricSelector from './MetricSelector';

// TODO: add percent/fixed
// TODO: remove navigate
export default function CreateInvestmentType() {
    const navigate = useNavigate()
    const [fixedAnnualReturn, setFixedAnnualReturn] = useState(false);
    const [fixedAnnualIncome, setFixedAnnualIncome] = useState(false);

    const nameRef = useRef(null);
    const descriptionRef = useRef(null);
    const expenseRatioRef = useRef(null);
    const taxabilityRef = useRef(null);

    const incomeDistribution = createDistributionState();
    const returnDistribution = createDistributionState();
    const [incomeFixed, setIncomeFixed] = useState(false);
    const [returnFixed, setReturnFixed] = useState(false);

    const handleInvestmentType = async () => {
        let data = {
            name: nameRef.current.value,
            description: descriptionRef.current.value,
            expenseRatio: parseFloat(expenseRatioRef.current.value),
            expectedAnnualIncome: {
                value: {},
                metric: incomeFixed ? "fixed" : "percent"
            },
            expectedAnnualReturn: {
                value: {}, 
                metric: returnFixed ? "fixed" : "percent"
            },
            taxability: taxabilityRef.current.value === "Taxable",
        }

        data.expectedAnnualIncome.value = distributionStateToObject(incomeDistribution, "Please input valid income values");
        data.expectedAnnualReturn.value = distributionStateToObject(returnDistribution, "Please input valid return values");       

        try {
            if (!nameRef.current.value || !descriptionRef.current.value || !expenseRatioRef.current.value) {
                alert("Please fill in all required fields");
                return;
            }
            if (!validateDistributionState(incomeDistribution) || !validateDistributionState(returnDistribution)) {
                return;
            }

            let investmentType = null;
            const response = await axios.post("/test/InvestmentType", data);
            investmentType = response.data;
            navigate('./investment');
        } catch (error) {
            console.error("Error creating investment type:", error);
            console.log(data)
            alert("Failed to create investment type. Please try again.");
        }
    };

    return (
        <div className = "form-container"> 
            <h2> Investment Type </h2>
            <div className='form-label'> Name </div>
            <input className="input-field" placeholder = "Name" ref = {nameRef}/>
            <div className='form-label'> Description </div>
            <input className="input-field" placeholder = "Description" ref = {descriptionRef}/> 
            <div className='form-label'> Expense Ratio </div>
            <input className="input-field" placeholder = "Expense Ratio" type="number" step="any" ref = {expenseRatioRef}/>

            <div className='form-label'> Expected Annual Income </div>
            <MetricSelector fixed={incomeFixed} setFixed={setIncomeFixed} />
            <DistributionSelector state={incomeDistribution}/>
            
            <div className='form-label'> Expected Annual Return </div>
            <MetricSelector fixed={returnFixed} setFixed={setReturnFixed} />
            <DistributionSelector state={returnDistribution}/>

            <div className='form-label'> Taxability </div>
            <select ref = {taxabilityRef} className="input-field">
                <option> Tax Exempt </option>
                <option> Taxable </option>
            </select>
            <button type="button" className="button secondary" onClick = {handleInvestmentType}> Create Investment Type </button>
        </div>
    )
}