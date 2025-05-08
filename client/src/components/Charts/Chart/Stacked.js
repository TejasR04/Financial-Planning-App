import React from "react";
import { Bar } from 'react-chartjs-2';
import { Chart, BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend } from 'chart.js';
import "../../../stylesheets/Chart.css";

Chart.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

const calculateAverage = (arr) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

const calculateMedian = (arr) => {
if (!arr || arr.length === 0) return 0;
const sortedArr = [...arr].sort((a, b) => a - b);
const mid = Math.floor(sortedArr.length / 2);
return sortedArr.length % 2 !== 0 ? sortedArr[mid] : (sortedArr[mid - 1] + sortedArr[mid]) / 2;
};

// AI: color palette
const PREDEFINED_COLORS = [
  'rgba(255, 99, 132, 0.7)', 'rgba(54, 162, 235, 0.7)', 'rgba(255, 206, 86, 0.7)',
  'rgba(75, 192, 192, 0.7)', 'rgba(153, 102, 255, 0.7)', 'rgba(255, 159, 64, 0.7)',
  'rgba(199, 99, 132, 0.7)', 'rgba(84, 192, 235, 0.7)', 'rgba(199, 206, 86, 0.7)',
  'rgba(105, 192, 192, 0.7)', 'rgba(183, 102, 255, 0.7)', 'rgba(199, 159, 64, 0.7)'
];
const OTHER_COLOR = 'rgba(128, 128, 128, 0.7)';

const quantityDisplayNames = {
    investments: "Breakdown of Investments",
    incomeByEventSeries: "Breakdown of Income by Event Series",
    expensesByEventSeries: "Breakdown of Expenses by Event Series"
};

export default function Stacked({ props }) {
  const { runs, quantityKey, aggregationType } = props;
  // hardcoded, not prompted from user
  const AGGREGATION_THRESHOLD_PERCENT = 5;
  
  console.log(props)

  const getData = () => {
    if (!runs || runs.length === 0) {
        console.error("no runs data available");
        return null;
    }

    const yearlyData = new Map(); 
    const allYears = new Set();
    const allCategoryNames = new Set();

    runs.forEach(run => {
      run.forEach(yearObj => {
        allYears.add(yearObj.year);
        if (!yearlyData.has(yearObj.year)) {
          yearlyData.set(yearObj.year, {});
        }
        const currentYearCategories = yearlyData.get(yearObj.year);

        const addValueToCategory = (catName, amount) => {
          allCategoryNames.add(catName);
          if (!currentYearCategories[catName]) {
            currentYearCategories[catName] = [];
          }
          currentYearCategories[catName].push(amount);
        };

        if (quantityKey === 'investments' && yearObj.investments) {
          for (const invId in yearObj.investments) {
            const invData = yearObj.investments[invId];
            addValueToCategory(invData.name, invData.value);
          }
        } else if (quantityKey === 'incomeByEventSeries' && yearObj.incomeByEventSeries) {
          for (const seriesId in yearObj.incomeByEventSeries) {
            const seriesData = yearObj.incomeByEventSeries[seriesId];
            addValueToCategory(seriesData.name, seriesData.amount);
          }
        } else if (quantityKey === 'expensesByEventSeries' && yearObj.expensesByEventSeries) {
          for (const seriesId in yearObj.expensesByEventSeries) {
            const seriesData = yearObj.expensesByEventSeries[seriesId];
            addValueToCategory(seriesData.name, seriesData.amount);
          }
        }
      });
    });

    const sortedYears = Array.from(allYears).sort((a, b) => a - b);
    const aggregatedYearlyData = []; 

    sortedYears.forEach(year => {
      const yearCategoriesRaw = yearlyData.get(year) || {};
      const aggregatedCategories = {};
      let totalForYearAggregated = 0;
      for (const catName in yearCategoriesRaw) {
        const values = yearCategoriesRaw[catName];
        const aggValue = aggregationType === 'median' ? calculateMedian(values) : calculateAverage(values);
        aggregatedCategories[catName] = aggValue;
        totalForYearAggregated += aggValue;
      }
      aggregatedYearlyData.push({ year, categories: aggregatedCategories, total: totalForYearAggregated });
    });
    
    console.log("aggregated yearly data:", aggregatedYearlyData);

    const categoryMaxContribution = new Map(); 
    allCategoryNames.forEach(catName => {
      let maxPercent = 0;
      aggregatedYearlyData.forEach(yearData => {
        if (yearData.categories[catName] !== undefined && yearData.categories[catName] > 0) {
          if (yearData.total > 0) {
            const percent = (yearData.categories[catName] / yearData.total) * 100;
            if (percent > maxPercent) {
              maxPercent = percent;
            }
          }
        }
      });
      categoryMaxContribution.set(catName, maxPercent);
    });

    // add category to other if it's under the threshold
    const categoriesToGroupAsOther = new Set();
    categoryMaxContribution.forEach((maxPercent, catName) => {
      if (maxPercent < AGGREGATION_THRESHOLD_PERCENT) {
        categoriesToGroupAsOther.add(catName);
      }
    });
    console.log("other:", Array.from(categoriesToGroupAsOther));

    // negate the other categories for the main categories
    const chartLabels = sortedYears.map(String);
    const datasets = [];
    const mainCategoryNames = Array.from(allCategoryNames).filter(name => !categoriesToGroupAsOther.has(name));
    console.log("Main category names:", mainCategoryNames);

    mainCategoryNames.sort((a,b) => a.localeCompare(b));

    const categoryColors = new Map();
    let colorIdx = 0;

    mainCategoryNames.forEach(catName => {
      const data = aggregatedYearlyData.map(yearData => yearData.categories[catName] || 0);
      if (!categoryColors.has(catName)) {
        categoryColors.set(catName, PREDEFINED_COLORS[colorIdx % PREDEFINED_COLORS.length]);
        colorIdx++;
      }
      datasets.push({
        label: catName,
        data: data,
        backgroundColor: categoryColors.get(catName),
      });
    });

    const otherData = new Array(chartLabels.length).fill(0);
    let hasOtherData = false;
    if (categoriesToGroupAsOther.size > 0) { 
        aggregatedYearlyData.forEach((yearData, index) => {
          categoriesToGroupAsOther.forEach(catName => {
            otherData[index] += (yearData.categories[catName] || 0);
          });
          if (otherData[index] > 0) hasOtherData = true;
        });
    }


    if (hasOtherData) {
      datasets.push({
        label: "Other",
        data: otherData,
        backgroundColor: OTHER_COLOR,
      });
    }

    return { labels: chartLabels, datasets };
  };

  const chartData = getData();

  if (!chartData || chartData.datasets.length === 0) {
    return <div className="chart-container"><p>No data available to generate stacked bar chart for the selected criteria.</p></div>;
  }

  const aggLabel = aggregationType === 'mean' ? 'Average' : (aggregationType === 'median' ? 'Median' : aggregationType);
  const chartTitleText = `${quantityDisplayNames[quantityKey]} - ${aggLabel}`;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: chartTitleText, font: { size: 18 } },
      tooltip: {
        mode: 'index',
        intersect: false,
        callbacks: {
          label: function(context) {
            let label = context.dataset.label || '';
            if (label) label += ': ';
            if (context.parsed.y !== null) {
              label += new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(context.parsed.y);
            }
            return label;
          },
          footer: function(tooltipItems) {
            let sum = 0;
            tooltipItems.forEach(function(tooltipItem) { sum += tooltipItem.parsed.y; });
            return 'Total: ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(sum);
          }
        }
      }
    },
    scales: {
      x: { stacked: true, title: { display: true, text: 'Year' } },
      y: { stacked: true, title: { display: true, text: 'Amount ($)' }, beginAtZero: true }
    }
  };

  return (
    <div className="chart-container">
      <Bar data={chartData} options={chartOptions} />
    </div>
  );
}