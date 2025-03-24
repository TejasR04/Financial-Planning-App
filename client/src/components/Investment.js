import React, {useState, useRef, useEffect} from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function createInvestment() {
    const navigate = useNavigate();
    const [investmentTypes, setInvestmentTypes] = useState([]);

    const investmentTypeRef = useRef(null);
    const valueRef = useRef(null);
    const taxStatusRef = useRef(null);

    const handleInvestment = async () => {
        let investment = null;
        const response = await axios.post("http://localhost:8000/test/Investment", {
            investmentType: investmentTypeRef.current.value,
            value: valueRef.current.value,
            taxStatus: taxStatusRef.current.value,
        });
        investment = response.data;
    };

    useEffect(() => {
        const fetchInvestmentTypes = async () => {
            try {
                const res = await axios.get("http://localhost:8000/test/InvestmentType");
                setInvestmentTypes(res.data);
            } catch (err) {
                console.error("Error fetching investment types:", err);
            }
        };
        fetchInvestmentTypes();
    }, []);

    return (
        <div className = "form-container" style = {{width: "550px", height: "auto", display: "flex", flexDirection: "column", justifyContent: "flex-start", gap: "12px", padding: "16px", borderRadius: "12px", boxShadow: "0 4px 20px rgba(0,0,0,0.08)", margin: "0 auto"}}>
            <select style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                {investmentTypes.map((type) => (
                    <option key={type._id} value={type._id} ref = {investmentTypeRef}>
                        {type.name}
                    </option>
                ))}
            </select>
            <input placeholder = "Value" ref = {valueRef} type = "number" style = {{border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}/>
            <select ref = {taxStatusRef} style = {{flex: 1, border: "1px solid #ccc", borderRadius: "8px", padding: "8px 12px"}}>
                <option> Non Tax Retirement </option>
                <option> Pre Tax Retirement </option>
                <option> After Tax Retirement </option>
            </select> 
            <button style = {{border: "none", backgroundColor: "#93c5fd", borderRadius: "8px", cursor: "pointer", marginTop: "12px", transition: "background-color 0.2s ease, transform 0.1s ease"}} onClick = {handleInvestment}> Create Investment </button>
        </div>
    )
}