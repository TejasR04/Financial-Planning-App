import React from "react";
import { Line } from 'react-chartjs-2';
import { Chart, Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend } from 'chart.js';
Chart.register(Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);
import "../../../stylesheets/Chart.css";

export default function SuccessLine({ props }) {
  const runs = props.runs;
  const financialGoal = props.financialGoal;

  const getData = (runs, financialGoal) => {
    // console.log("runs", runs);
    if (!runs || runs.length === 0) return [];
    // collect unique years
    const yearSet = new Set();
    runs.forEach(run => run.forEach(y => yearSet.add(y.year)));
    const years = Array.from(yearSet).sort((a, b) => a - b);
    // console.log("years", years);
  
    // for each year, count successes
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
  
    // calculate percentage for each year
    return years.map(year => ({
      year,
      probability: totalCounts[year] > 0 ? (successCounts[year] / totalCounts[year]) * 100 : 0
    }));
  }
  
  const data = getData(runs, financialGoal);
  
  const chartData = {
    labels: data.map(d => d.year),
    datasets: [
      {
        label: 'Probability of Success (%)',
        data: data.map(d => d.probability),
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
      tooltip: { enabled: true },
      title: {
        display: true,
        text: 'Probability of Success Over Time',
        font: {
          size: 18
        }
      }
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
    <div className={"chart-container"}>
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}