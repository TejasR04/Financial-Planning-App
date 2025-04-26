import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

export default function createInvestment() {
  const navigate = useNavigate();
  const { scenarioId } = useParams();
  const [investmentTypes, setInvestmentTypes] = useState([]);
  const [investments, setInvestments] = useState([]);

  const investmentTypeRef = useRef(null);
  const valueRef = useRef(null);
  const taxStatusRef = useRef(null);

  const handleInvestment = async () => {
    if (!scenarioId) {
      alert("No scenario selected. Please select a scenario first.");
      return;
    }
    try {
      const response = await axios.post(
        `http://localhost:8000/test/Scenario/${scenarioId}/Investment`,
        {
          investmentType: investmentTypeRef.current.value,
          value: parseFloat(valueRef.current.value),
          taxStatus: taxStatusRef.current.value,
        }
      );

      setInvestments([...investments, response.data]);
      valueRef.current.value = "";

      alert("Investment added successfully to the scenario!");
    } catch (error) {
      console.error("Error adding investment:", error);
      alert("Failed to add investment. Please try again.");
    }
  };

  // useEffect(() => {
  //   const fetchInvestmentTypes = async () => {
  //     try {
  //       const res = await axios.get(
  //         "http://localhost:8000/test/InvestmentType"
  //       );
  //       setInvestmentTypes(res.data);
  //     } catch (err) {
  //       console.error("Error fetching investment types:", err);
  //     }
  //   };
  //   fetchInvestmentTypes();
  // }, []);

  useEffect(() => {
    const fetchScenarioInvestments = async () => {
      if (!scenarioId) return;
      try {
        const res = await axios.get(
          `http://localhost:8000/test/Scenario/${scenarioId}`
        );
        if (res.data && res.data.investments) {
          setInvestments(res.data.investments);
        }
      } catch (err) {
        console.error("Error fetching scenario investments:", err);
      }
    };
    fetchScenarioInvestments();
  }, [scenarioId]);

  return (
    <div
      className="form-container"
      style={{
        width: "550px",
        height: "auto",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: "12px",
        padding: "16px",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        margin: "0 auto",
      }}
    >
      <select
        style={{
          flex: 1,
          border: "1px solid #ccc",
          borderRadius: "8px",
          padding: "8px 12px",
        }}
      >
        {investmentTypes.map((type) => (
          <option key={type._id} value={type._id} ref={investmentTypeRef}>
            {type.name}
          </option>
        ))}
      </select>
      <input
        placeholder="Value"
        ref={valueRef}
        type="number"
        style={{
          border: "1px solid #ccc",
          borderRadius: "8px",
          padding: "8px 12px",
        }}
      />
      <select
        ref={taxStatusRef}
        style={{
          flex: 1,
          border: "1px solid #ccc",
          borderRadius: "8px",
          padding: "8px 12px",
        }}
      >
        <option> Non Tax Retirement </option>
        <option> Pre Tax Retirement </option>
        <option> After Tax Retirement </option>
      </select>
      <button
        style={{
          border: "none",
          backgroundColor: "#93c5fd",
          borderRadius: "8px",
          cursor: "pointer",
          marginTop: "12px",
          transition: "background-color 0.2s ease, transform 0.1s ease",
        }}
        onClick={handleInvestment}
      >
        {" "}
        Create Investment{" "}
      </button>
    </div>
  );
}
