import React from "react";
import { Line } from "react-chartjs-2";
import { Chart, Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend } from "chart.js";
import "../../../stylesheets/Chart.css";

Chart.register(Title, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);

const calculateMedian = (arr) => {
  if (!arr || arr.length === 0) return 0;
  const sortedArr = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sortedArr.length / 2);
  return sortedArr.length % 2 !== 0 ? sortedArr[mid] : (sortedArr[mid - 1] + sortedArr[mid]) / 2;
};

export default function VsParameter({ props }) {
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

    const labels = simulationOutput.map((entry) => {
      const paramValueDetails = entry.paramValue[paramKey];
      return paramValueDetails?.value || "N/A";
    });

    const dataPoints = simulationOutput.map((entry) => {
      const allRuns = entry.results;

      if (quantityType === "probabilityOfSuccess") {
        // calculate final probability of success
        const finalYearData = allRuns.map((run) => run[run.length - 1]);
        const successCount = finalYearData.filter((data) => data.totalInvestments >= financialGoal).length;
        return (successCount / finalYearData.length) * 100;
      } else if (quantityType === "medianInvestments") {
        // calculate final median total investments
        const finalYearData = allRuns.map((run) => run[run.length - 1]?.totalInvestments || 0);
        return calculateMedian(finalYearData);
      }
      return 0;
    });

    return {
      labels,
      datasets: [
        {
          label: quantityType === "probabilityOfSuccess" ? "Final Probability of Success (%)" : "Final Median Total Investments ($)",
          data: dataPoints,
          fill: false,
          borderColor: "rgb(75, 192, 192)",
          tension: 0.1,
        },
      ],
    };
  };

  const { labels, datasets } = getData();

  const chartData = {
    labels: labels,
    datasets: datasets,
  };

  const yAxisLabel =
    quantityType === "probabilityOfSuccess" ? "Final Probability (%)" : "Final Median Total Investments ($)";
  const chartTitleText = `${quantityType === "probabilityOfSuccess" ? "Final Probability of Success" : "Final Median Total Investments"} vs. ${parameterDisplayName}`;

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: true,
        position: "top",
      },
      tooltip: { enabled: true },
      title: {
        display: true,
        text: chartTitleText,
        font: {
          size: 18,
        },
      },
    },
    scales: {
      y: {
        title: { display: true, text: yAxisLabel },
      },
      x: {
        title: { display: true, text: parameterDisplayName },
      },
    },
  };

  if (datasets.length === 0) {
    return <div className="chart-container"><p>No data available to display chart.</p></div>;
  }

  return (
    <div className="chart-container">
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}