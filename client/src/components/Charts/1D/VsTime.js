import React from "react";
import { Line } from 'react-chartjs-2';
import { Chart, Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend } from 'chart.js';
import "../../../stylesheets/Chart.css";

Chart.register(Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);

const lineColors = [
  'rgb(75, 192, 192)', 'rgb(255, 99, 132)', 'rgb(54, 162, 235)',
  'rgb(255, 206, 86)', 'rgb(153, 102, 255)', 'rgb(255, 159, 64)',
  'rgb(201, 203, 207)', 'rgb(75, 192, 100)', 'rgb(192, 75, 100)',
  'rgb(100, 75, 192)'
];

const calculateMedian = (arr) => {
  if (!arr || arr.length === 0) return 0;
  const sortedArr = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sortedArr.length / 2);
  return sortedArr.length % 2 !== 0 ? sortedArr[mid] : (sortedArr[mid - 1] + sortedArr[mid]) / 2;
};

export default function VsTime({ props }) {
  const { simulationOutput, financialGoal, quantityType, parameterDisplayName } = props;

  const getData = () => {
    if (!simulationOutput || simulationOutput.length === 0 || !simulationOutput[0].paramValue) {
      return { labels: [], datasets: [] }; 
    }

    // try to guess paramkey, there should only be one paramKey in the simulationOutput
    const paramKey = Object.keys(simulationOutput[0].paramValue)[0];

    if (!paramKey) {
        console.error("couldn't find paramkey");
        return { labels: [], datasets: [] };
    }

    const yearSet = new Set();
    simulationOutput.forEach(paramEntry => {
      paramEntry.results.forEach(run => {
        run.forEach(yearData => yearSet.add(yearData.year));
      });
    });
    const sortedYears = Array.from(yearSet).sort((a, b) => a - b);

    const datasets = simulationOutput.map((paramEntry, index) => {
      const paramValueDetails = paramEntry.paramValue[paramKey];
      let lineLabel;

      if (paramValueDetails === undefined) {
        console.warn(`paramValueDetails is undefined for key ${paramKey} in entry:`, paramEntry);
        lineLabel = `${parameterDisplayName}: N/A`; 
      } else if (paramKey === "rothConversionOpt") {
        lineLabel = `Roth Conversion Optimizer: ${paramValueDetails ? "Enabled" : "Disabled"}`;
      } else {
        lineLabel = `${parameterDisplayName}: ${paramValueDetails?.value || 'N/A'}`;
      }

      const dataPoints = sortedYears.map(year => {
        const yearlyDataForParam = paramEntry.results.map(run => run.find(data => data.year === year)).filter(Boolean);

        if (quantityType === "probabilityOfSuccess") {
          if (yearlyDataForParam.length === 0) return 0;
          const successCount = yearlyDataForParam.filter(data => data.totalInvestments >= financialGoal).length;
          return (successCount / yearlyDataForParam.length) * 100;
        } else if (quantityType === "medianInvestments") {
          if (yearlyDataForParam.length === 0) return 0;
          const investments = yearlyDataForParam.map(data => data.totalInvestments);
          return calculateMedian(investments);
        }
        return 0;
      });

      return {
        label: lineLabel,
        data: dataPoints,
        fill: false,
        borderColor: lineColors[index % lineColors.length],
        tension: 0.1
      };
    });

    return { labels: sortedYears, datasets };
  };

  const { labels, datasets } = getData();

  const chartData = {
    labels: labels,
    datasets: datasets
  };

  const yAxisLabel = quantityType === "probabilityOfSuccess" ? "Probability (%)" : "Median Total Investments ($)";
  const chartTitleText = `${quantityType === "probabilityOfSuccess" ? "Probability of Success" : "Median Total Investments"} Over Time by ${parameterDisplayName || 'Parameter'}`;


  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { 
        display: true,
        position: 'top',
      },
      tooltip: { enabled: true },
      title: {
        display: true,
        text: chartTitleText,
        font: {
          size: 18
        }
      }
    },
    scales: {
      y: {
        min: quantityType === "probabilityOfSuccess" ? 0 : undefined,
        max: quantityType === "probabilityOfSuccess" ? 100 : undefined,
        title: { display: true, text: yAxisLabel }
      },
      x: {
        title: { display: true, text: 'Year' }
      }
    }
  };

  if (datasets.length === 0) { 
    return <div className="chart-container"><p>No data available to display chart.</p></div>;
  }

  return (
    <div className={"chart-container"}>
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}