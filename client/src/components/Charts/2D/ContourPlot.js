import React, { useEffect, useRef } from "react";
import Plotly from 'plotly.js-dist';
import "../../../stylesheets/Chart.css";

const calculateMedian = (arr) => {
  if (!arr || arr.length === 0) return 0;
  const sortedArr = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sortedArr.length / 2);
  return sortedArr.length % 2 !== 0 ? sortedArr[mid] : (sortedArr[mid - 1] + sortedArr[mid]) / 2;
};

export default function ContourPlot({ props }) {
  const { simulationOutput, simulationParams, quantityType, parameterNames, financialGoal } = props;
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !simulationOutput || simulationOutput.length === 0) return;

    // Extract parameter keys (should be 2 for 2D exploration)
    const paramKeys = Object.keys(simulationParams);
    if (paramKeys.length !== 2) {
      console.error("ContourPlot requires exactly 2 parameters");
      return;
    }

    const param1Key = paramKeys[0];
    const param2Key = paramKeys[1];

    // Extract unique parameter values for each dimension
    const uniqueParam1Values = Array.from(new Set(
      simulationOutput.map(entry => entry.param1Value)
    )).sort((a, b) => a - b);

    const uniqueParam2Values = Array.from(new Set(
      simulationOutput.map(entry => entry.param2Value)
    )).sort((a, b) => a - b);

    // Calculate z-values (success probability or median investments)
    const zValues = [];
    for (let i = 0; i < uniqueParam1Values.length; i++) {
      const row = [];
      for (let j = 0; j < uniqueParam2Values.length; j++) {
        const matchingEntry = simulationOutput.find(
          entry => entry.param1Value === uniqueParam1Values[i] && 
                   entry.param2Value === uniqueParam2Values[j]
        );

        if (matchingEntry) {
          // Get the last year data points for each simulation run
          const lastYearData = matchingEntry.results.map(run => {
            // Sort by year to get the final year
            const sortedByYear = [...run].sort((a, b) => b.year - a.year);
            return sortedByYear[0]; // Last year's data
          });

          if (quantityType === "probabilityOfSuccess") {
            // Calculate success probability
            const successCount = lastYearData.filter(data => 
              data && data.totalInvestments >= (financialGoal || 0)
            ).length;
            const probability = (successCount / lastYearData.length) * 100;
            row.push(probability);
          } else if (quantityType === "medianInvestments") {
            // Calculate median investments
            const investments = lastYearData.map(data => data?.totalInvestments || 0);
            row.push(calculateMedian(investments));
          }
        } else {
          row.push(null); // No data for this combination
        }
      }
      zValues.push(row);
    }

    // Create the contour plot
    const data = [{
      z: zValues,
      x: uniqueParam2Values,
      y: uniqueParam1Values,
      type: 'contour',
      colorscale: 'Viridis',
      contours: {
        coloring: 'heatmap',
        showlabels: true,
        labelfont: {
          family: 'Raleway',
          size: 12,
          color: 'white',
        }
      },
      colorbar: {
        title: quantityType === "probabilityOfSuccess" 
          ? "Probability (%)" 
          : "Median Investments ($)",
        titleside: 'right',
        titlefont: {
          size: 14,
          family: 'Arial, sans-serif'
        }
      }
    }];

    const title = quantityType === "probabilityOfSuccess" 
      ? `Probability of Success (%)` 
      : `Median Total Investments ($)`;

    const layout = {
      title: title,
      xaxis: {
        title: parameterNames[1] || param2Key
      },
      yaxis: {
        title: parameterNames[0] || param1Key
      },
      autosize: true,
      margin: {
        l: 65,
        r: 50,
        b: 65,
        t: 90,
      },
      height: 600
    };

    Plotly.newPlot(chartRef.current, data, layout, {responsive: true});

    // Cleanup
    return () => {
      if (chartRef.current) {
        Plotly.purge(chartRef.current);
      }
    };
  }, [simulationOutput, simulationParams, quantityType, parameterNames, financialGoal]);

  return (
    <div ref={chartRef} className="contour-plot-container" style={{ width: '100%', height: '600px' }}></div>
  );
}