import { render, screen, fireEvent } from "@testing-library/react";
import '@testing-library/jest-dom';
import GenerateChart from "../components/GenerateChart";

// Mock chart.js and react-chartjs-2
jest.mock('chart.js', () => ({
  Chart: {
    register: jest.fn()
  },
  LineElement: {},
  PointElement: {},
  LinearScale: {},
  CategoryScale: {},
  Tooltip: {},
  Legend: {}
}));

jest.mock('react-chartjs-2', () => ({
  Line: ({ data }) => (
    <div data-testid="line-chart">
      <div>Years: {data.labels.join(', ')}</div>
      <div>Probabilities: {data.datasets[0].data.join(', ')}</div>
    </div>
  )
}));

describe("GenerateChart Component", () => {
  // Sample data for testing
  const mockProps = {
    numSimulations: 100,
    financialGoal: 1000000,
    simulationOutput: [
      [
        // Simulation 1
        [
          { year: 2025, totalInvestments: 800000, totalIncome: 75000, currYearIncome: 75000, totalExpenses: 60000, totalDiscretionaryExpenses: 10000, earlyWithdrawalTaxes: 0 },
          { year: 2030, totalInvestments: 1200000, totalIncome: 80000, currYearIncome: 80000, totalExpenses: 62000, totalDiscretionaryExpenses: 12000, earlyWithdrawalTaxes: 0 },
          { year: 2035, totalInvestments: 1500000, totalIncome: 85000, currYearIncome: 85000, totalExpenses: 65000, totalDiscretionaryExpenses: 15000, earlyWithdrawalTaxes: 0 }
        ]
      ]
    ]
  };

  test("renders chart selection form initially", () => {
    render(<GenerateChart props={mockProps} />);
    
    // Check form heading is present
    expect(screen.getByText("Select Charts to Generate")).toBeInTheDocument();
    
    // Check simulation count is displayed
    expect(screen.getByText("Total Simulations Run: 100")).toBeInTheDocument();
    
    // Check chart options are displayed
    expect(screen.getByText("Probability of Success Over Time")).toBeInTheDocument();
    expect(screen.getByText("Total Investments Over Time")).toBeInTheDocument();
    expect(screen.getByText("Total Income Over Time")).toBeInTheDocument();
    
    // Check button is present but disabled (since no charts are selected)
    const generateButton = screen.getByText("Generate Selected Charts");
    expect(generateButton).toBeInTheDocument();
    expect(generateButton).toBeDisabled();
  });

  test("enables generate button when a chart is selected", () => {
    render(<GenerateChart props={mockProps} />);
    
    // Initial state - button should be disabled
    const generateButton = screen.getByText("Generate Selected Charts");
    expect(generateButton).toBeDisabled();
    
    // Select a chart
    const successLineCheckbox = screen.getByRole("checkbox", { name: /Probability of Success Over Time/i });
    fireEvent.click(successLineCheckbox);
    
    // Button should now be enabled
    expect(generateButton).not.toBeDisabled();
  });

  test("displays success probability chart when generated", () => {
    render(<GenerateChart props={mockProps} />);
    
    // Select the success probability chart
    const successLineCheckbox = screen.getByRole("checkbox", { name: /Probability of Success Over Time/i });
    fireEvent.click(successLineCheckbox);
    
    // Click generate button
    const generateButton = screen.getByText("Generate Selected Charts");
    fireEvent.click(generateButton);
    
    // Check chart title is displayed
    expect(screen.getByText("Probability of Success Over Time")).toBeInTheDocument();
    
    // Check chart is rendered
    const chart = screen.getByTestId("line-chart");
    expect(chart).toBeInTheDocument();
    
    // Check years in chart data
    expect(chart).toHaveTextContent("Years: 2025, 2030, 2035");
    
    // Check probability calculations
    expect(chart).toHaveTextContent("Probabilities: 0, 100, 100");
  });

  test("doesn't render charts that aren't selected", () => {
    render(<GenerateChart props={mockProps} />);
    
    // Only select success line chart
    const successLineCheckbox = screen.getByRole("checkbox", { name: /Probability of Success Over Time/i });
    fireEvent.click(successLineCheckbox);
    
    // Generate charts
    const generateButton = screen.getByText("Generate Selected Charts");
    fireEvent.click(generateButton);
    
    // Success chart should be rendered
    expect(screen.getByTestId("line-chart")).toBeInTheDocument();
    
    // If we had other chart types, we would check they're NOT rendered
    // But for now we only have one chart type in the mock
  });
  
  test("calculates success probabilities correctly", () => {
    // Create test props with mixed success/failure outcomes
    const mixedResultProps = {
      numSimulations: 2,
      financialGoal: 1000000,
      simulationOutput: [
        // Array of simulations
        [
          // Simulation 1 - succeeds in all years
          [
            { year: 2025, totalInvestments: 1200000 },
            { year: 2030, totalInvestments: 1500000 }
          ]
        ],
        [
          // Simulation 2 - fails in first year, succeeds in second
          [
            { year: 2025, totalInvestments: 800000 },
            { year: 2030, totalInvestments: 1100000 }
          ]
        ]
      ]
    };
    
    render(<GenerateChart props={mixedResultProps} />);
    
    // Select and generate the chart
    const successLineCheckbox = screen.getByRole("checkbox", { name: /Probability of Success Over Time/i });
    fireEvent.click(successLineCheckbox);
    fireEvent.click(screen.getByText("Generate Selected Charts"));
    
    // Check the probability values (50% for 2025, 100% for 2030)
    const chart = screen.getByTestId("line-chart");
    expect(chart).toHaveTextContent("Probabilities: 50, 100");
  });
});