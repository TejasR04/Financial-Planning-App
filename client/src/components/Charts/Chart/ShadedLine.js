import React from "react";
import { Line } from 'react-chartjs-2';
import {
  Chart,
  Title,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

Chart.register(
  Title,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler
);

// helper function to calculate percentiles
const calculatePercentile = (sortedArray, percentile) => {
  if (!sortedArray || sortedArray.length === 0) {
    return 0;
  }
  const index = (percentile / 100) * (sortedArray.length - 1);
  if (Number.isInteger(index)) {
    return sortedArray[index];
  } else {
    const lowerIndex = Math.floor(index);
    const upperIndex = Math.ceil(index);
    const weight = index - lowerIndex;
    if (upperIndex >= sortedArray.length) return sortedArray[lowerIndex]; // Handle edge case
    return sortedArray[lowerIndex] * (1 - weight) + sortedArray[upperIndex] * weight;
  }
};

const quantityDisplayNames = {
  totalInvestments: "Total Investments",
  totalIncome: "Total Income",
  totalExpenses: "Total Expenses (including taxes)",
  earlyWithdrawalTax: "Early Withdrawal Tax",
  discretionaryExpenses: "Percentage of Discretionary Expenses Incurred"
};

export default function ShadedLine({ props }) {
  const runs = props.runs;
  const financialGoal = props.financialGoal;
  const quantityKey = props.quantityKey;

  const getData = (currentRuns, currentQuantityKey) => {
    const yearSet = new Set();
    const yearlyDataCollector = {}; // { year: [values_from_all_runs] }

    currentRuns.forEach(run => {
      if (!run) return;
      run.forEach(yearDataPoint => {
        if (currentQuantityKey === 'discretionaryExpenses') {
          if (!yearDataPoint || !yearDataPoint.totalExpenses || !yearDataPoint.totalDiscretionaryExpenses) return;
          yearDataPoint[currentQuantityKey] = (yearDataPoint.totalDiscretionaryExpenses / yearDataPoint.totalExpenses) * 100;
        }
        else if (!yearDataPoint || yearDataPoint[currentQuantityKey] === undefined) return;
        
        yearSet.add(yearDataPoint.year);
        if (!yearlyDataCollector[yearDataPoint.year]) {
          yearlyDataCollector[yearDataPoint.year] = [];
        }
        yearlyDataCollector[yearDataPoint.year].push(yearDataPoint[currentQuantityKey]);
      });
    });

    const sortedYears = Array.from(yearSet).sort((a, b) => a - b);

    return sortedYears.map(year => {
      const valuesForYear = yearlyDataCollector[year] ? yearlyDataCollector[year].sort((a, b) => a - b) : [];
      return {
        year,
        p10: calculatePercentile(valuesForYear, 10),
        p20: calculatePercentile(valuesForYear, 20),
        p30: calculatePercentile(valuesForYear, 30),
        p40: calculatePercentile(valuesForYear, 40),
        p50: calculatePercentile(valuesForYear, 50),
        p60: calculatePercentile(valuesForYear, 60),
        p70: calculatePercentile(valuesForYear, 70),
        p80: calculatePercentile(valuesForYear, 80),
        p90: calculatePercentile(valuesForYear, 90),
      };
    });
  };

  const processedData = getData(runs, quantityKey);

  if (processedData.length === 0) {
    return <p>Not enough data to plot for the selected quantity.</p>;
  }

  const labels = processedData.map(d => d.year.toString());
  // teal
  const baseColor = '75, 192, 192';

  const datasets = [
    // lower bounds - labeled for tooltip
    {
      label: '10th Percentile',
      data: processedData.map(d => d.p10),
      borderColor: 'transparent', pointRadius: 0, showLine: false, hidden: true, // hidden from legend
    },
    { 
      label: '10-90th Percentile', 
      tooltipLabel: '90th Percentile',
      data: processedData.map(d => d.p90),
      backgroundColor: `rgba(${baseColor}, 0.1)`, borderColor: `rgba(${baseColor}, 0.1)`,
      pointRadius: 0, showLine: false, fill: '-1', order: 1,
    },
    {
      label: '20th Percentile',
      data: processedData.map(d => d.p20),
      borderColor: 'transparent', pointRadius: 0, showLine: false, hidden: true,
    },
    {
      label: '20-80th Percentile',
      tooltipLabel: '80th Percentile',
      data: processedData.map(d => d.p80),
      backgroundColor: `rgba(${baseColor}, 0.2)`, borderColor: `rgba(${baseColor}, 0.2)`,
      pointRadius: 0, showLine: false, fill: '-1', order: 2,
    },
    {
      label: '30th Percentile',
      data: processedData.map(d => d.p30),
      borderColor: 'transparent', pointRadius: 0, showLine: false, hidden: true,
    },
    {
      label: '30-70th Percentile',
      tooltipLabel: '70th Percentile',
      data: processedData.map(d => d.p70),
      backgroundColor: `rgba(${baseColor}, 0.3)`, borderColor: `rgba(${baseColor}, 0.3)`,
      pointRadius: 0, showLine: false, fill: '-1', order: 3,
    },
    {
      label: '40th Percentile',
      data: processedData.map(d => d.p40),
      borderColor: 'transparent', pointRadius: 0, showLine: false, hidden: true,
    },
    {
      label: '40-60th Percentile',
      tooltipLabel: '60th Percentile',
      data: processedData.map(d => d.p60),
      backgroundColor: `rgba(${baseColor}, 0.4)`, borderColor: `rgba(${baseColor}, 0.4)`,
      pointRadius: 0, showLine: false, fill: '-1', order: 4,
    },
    {
      label: 'Median',
      data: processedData.map(d => d.p50),
      borderColor: `rgb(${baseColor})`,
      backgroundColor: `rgb(${baseColor})`,
      tension: 0.1,
      fill: false,
      pointRadius: 2,
      borderWidth: 2,
      order: 5
    }
  ];

  if (quantityKey === 'totalInvestments' && financialGoal !== undefined && financialGoal !== null) {
    datasets.push({
      label: 'Financial Goal',
      data: labels.map(() => financialGoal),
      borderColor: 'red',
      borderDash: [5, 5],
      pointRadius: 0,
      fill: false,
      borderWidth: 2,
      order: 6
    });
  }

  const chartData = {
    labels: labels,
    datasets: datasets,
  };

  const chartTitle = quantityDisplayNames[quantityKey] || quantityKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          // ignore hidden datasets in legend
          filter: (legendItem, chartData) => {
            return legendItem.text !== undefined && legendItem.text !== null && legendItem.text !== '' && (!legendItem.text.includes('Percentile') || legendItem.text.includes('-'));
          }
        }
      },
      title: {
        display: true,
        text: `Breakdown of ${chartTitle} by Year`,
        font: {
          size: 18
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      }
    },
    scales: {
      y: {
        display: true,
        type: 'linear',
        title: {
          display: true,
          text: chartTitle + (quantityKey === 'discretionaryExpenses' ? ' (%)' : '')
        },
        beginAtZero: quantityKey !== 'earlyWithdrawalTax' // Allow negative for tax if possible, else start at 0
      },
      x: {
        title: {
          display: true,
          text: 'Year'
        }
      }
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    }
  };

  return (
    <div className={"chart-container"}>
      <Line data={chartData} options={chartOptions} />
    </div>
  );
}