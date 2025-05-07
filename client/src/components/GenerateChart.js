import React, {useState} from "react";
import { Line } from 'react-chartjs-2';
import { Chart, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend } from 'chart.js';
Chart.register(LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);
import "../stylesheets/Chart.css";

export default function GenerateChart( {props} ) {
  const [activeSection, setActiveSection] = useState("selectChartType");
  const [selectedCharts, setSelectedCharts] = useState({
    successLine: false,
    investmentsShaded: false,
    incomeShaded: false,
    expensesShaded: false,
    earlyWithdrawalsTaxShaded: false,
    discretionaryExpensesShaded: false,
    investmentsStacked: 'none',
    incomeStacked: 'none',
    expensesStacked: 'none',
  });
  const numSimulations = props.numSimulations;
  const simulationOutput = props.simulationOutput;
  const allRuns = simulationOutput.flat(); // array of runs [run][year]
  const financialGoal = props.financialGoal;

  console.log("simulationOutput", simulationOutput);
  console.log("allRuns", allRuns);
  console.log("allRuns[0]", allRuns[0]);

  const handleSelectedCharts = (event) => {
    const { name, value, type, checked } = event.target;
    setSelectedCharts(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };
  
  const handleGenerateSelectedCharts = () => {
    console.log("Generating selected charts:", selectedCharts);
    setActiveSection("showCharts");
  };

  function calculateSuccessProbabilities(runs, financialGoal) {
    if (!runs || runs.length === 0) return [];
    // Collect all unique years
    const yearSet = new Set();
    runs.forEach(run => run.forEach(y => yearSet.add(y.year)));
    const years = Array.from(yearSet).sort((a, b) => a - b);
  
    // For each year, count successes
    const successCounts = {};
    const totalCounts = {};
    years.forEach(year => {
      successCounts[year] = 0;
      totalCounts[year] = 0;
    });
  
    for (let run of runs) {
      for (let y of run) {
        totalCounts[y.year]++;
        if (y.totalInvestments >= financialGoal) {
          successCounts[y.year]++;
        }
      }
    }
  
    // Calculate percentage for each year
    return years.map(year => ({
      year,
      probability: totalCounts[year] > 0 ? (successCounts[year] / totalCounts[year]) * 100 : 0
    }));
  }
  
  const successData = calculateSuccessProbabilities(allRuns, financialGoal);
  
  const chartData = {
    labels: successData.map(d => d.year),
    datasets: [
      {
        label: 'Probability of Success (%)',
        data: successData.map(d => d.probability),
        fill: false,
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { display: true },
      tooltip: { enabled: true }
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        title: { display: true, text: 'Probability (%)' }
      },
      x: {
        title: { display: true, text: 'Year' }
      }
    }
  };

  return (
    <div>
      {activeSection === "selectChartType" && (
        <div className="form-container">
          <h2>Select Charts to Generate</h2>
          <p>Total Simulations Run: {numSimulations}</p>
          <div className="chart-section">
          <h3>Line Chart</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="successLine" 
              checked={selectedCharts.successLine} 
              onChange={handleSelectedCharts} 
            />
            Probability of Success Over Time
          </label>
        </div>

        <div className="chart-section">
          <h3>Shaded Line Chart</h3>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="investmentsShaded" 
              checked={selectedCharts.investmentsShaded} 
              onChange={handleSelectedCharts} 
            />
            Total Investments Over Time
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="incomeShaded" 
              checked={selectedCharts.incomeShaded} 
              onChange={handleSelectedCharts} 
            />
            Total Income Over Time
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="expensesShaded" 
              checked={selectedCharts.expensesShaded} 
              onChange={handleSelectedCharts} 
            />
            Total Expenses Over Time (including taxes)
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="earlyWithdrawalsTaxShaded" 
              checked={selectedCharts.earlyWithdrawalsTaxShaded} 
              onChange={handleSelectedCharts} 
            />
            Early Withdrawals Tax Over Time
          </label>
          <label className="chart-checkbox-label">
            <input 
              type="checkbox" 
              name="discretionaryExpensesShaded" 
              checked={selectedCharts.discretionaryExpensesShaded} 
              onChange={handleSelectedCharts} 
            />
            Percentage of Discretionary Expenses Incurred Over Time
          </label>
        </div>
        <div className="chart-section">
          <h3>Stacked Bar Chart</h3>
          <div className="form-group"> 
            <label htmlFor="investmentsStackedSelect" className="form-label">
              Breakdown of Investments
            </label>
            <select 
              id="investmentsStackedSelect"
              name="investmentsStacked"
              value={selectedCharts.investmentsStacked}
              onChange={handleSelectedCharts}
              className="input-field chart-select"
            >
              <option value="none">Don't Generate</option>
              <option value="mean">Generate using Mean</option>
              <option value="median">Generate using Median</option>
            </select>
          </div>
          <div className="form-group"> 
            <label htmlFor="incomeStackedSelect" className="form-label">
              Breakdown of Income by Series
            </label>
            <select 
              id="incomeStackedSelect"
              name="incomeStacked"
              value={selectedCharts.incomeStacked}
              onChange={handleSelectedCharts}
              className="input-field chart-select"
            >
              <option value="none">Don't Generate</option>
              <option value="mean">Generate using Mean</option>
              <option value="median">Generate using Median</option>
            </select>
          </div>
          <div className="form-group"> 
            <label htmlFor="expensesStackedSelect" className="form-label">
              Breakdown of Expenses by Series
            </label>
            <select 
              id="expensesStackedSelect"
              name="expensesStacked"
              value={selectedCharts.expensesStacked}
              onChange={handleSelectedCharts}
              className="input-field chart-select"
            >
              <option value="none">Don't Generate</option>
              <option value="mean">Generate using Mean</option>
              <option value="median">Generate using Median</option>
            </select>
          </div>
        </div>

        <button type="button" onClick={handleGenerateSelectedCharts} className="button primary submit" disabled={Object.values(selectedCharts).every(v => v === false || v === 'none')} >Generate Selected Charts </button>

        </div>
      )}

      {activeSection === "showCharts" && selectedCharts.successLine && (
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <h3>Probability of Success Over Time</h3>
          <Line data={chartData} options={chartOptions} />
        </div>
      )}
    </div>
  );
}