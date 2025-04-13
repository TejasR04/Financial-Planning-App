import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function Simulation() {
  const [cashInvestment, setCashInvestment] = useState(0);

  useEffect(() => {

    const getIncomeEvents = async () => {
        try {
            const response = await axios.get("http://localhost:8000/test/EventSeries");
            const incomeEvents = response.data.filter(event => event.type === "IncomeEventSeries");
            return incomeEvents;
        } catch (error) {
            console.error("Error fetching income events:", error);
            return [];
        }
    };

    const getInitialAmount = async (spec) => {
        try {
            console.log("📤 Sending spec:", spec); 
            const response = await axios.get("http://localhost:8000/IncomeEventSeries", {
                params: { spec }
            });
            return response.data.initialAmount;
        } catch (error) {
            console.error("Error fetching initial amount:", error);
            return 0;
        }
    };

    const runSimulation = async () => {
        const incomeEventsArray = await getIncomeEvents();
        let total = 0;

        for (let i = 0; i < incomeEventsArray.length; i++) {
            const spec = incomeEventsArray[i].specifications;
            console.log(spec);
            const amount = await getInitialAmount(spec);
            total += amount;
        }

        setCashInvestment(total);
    };

    runSimulation();
  }, []);

  return (
    <div>
      <h2>Simulation Result</h2>
      <p>Total Cash Investment: ${cashInvestment}</p>
    </div>
  );
}
