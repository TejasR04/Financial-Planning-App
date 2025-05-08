import { render, screen } from "@testing-library/react";
import '@testing-library/jest-dom';

// Mock Chart.js to avoid canvas rendering issues
jest.mock('chart.js', () => ({
  Chart: jest.fn(),
  registerables: [],
  register: jest.fn()
}));

// Mock react-chartjs-2 components with minimal implementation
jest.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="line-chart">Chart Rendered</div>
}));

// Import after mocks
import Charts from "../components/Charts";

describe("Charts Component", () => {
  test("renders chart successfully", () => {
    // Simple test data
    const data = {
      labels: ["2023", "2024", "2025"],
      datasets: [{ 
        label: "Test Data",
        data: [10, 20, 30] 
      }]
    };
    
    render(<Charts type="line" data={data} />);
    
    // Just verify the chart renders
    expect(screen.getByTestId("line-chart")).toBeInTheDocument();
  });
});