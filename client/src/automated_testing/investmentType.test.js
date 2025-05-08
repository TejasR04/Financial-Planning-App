import { render, screen } from "@testing-library/react";
import CreateInvestmentType from "../components/InvestmentType";
import '@testing-library/jest-dom';

// Mock the required dependencies
jest.mock("bson", () => ({
  ObjectId: jest.fn(() => ({ toString: () => "mock-id-12345" }))
}));

// Mock distribution components to simplify testing
jest.mock("../components/DistributionSelector", () => {
  const mock = () => <div data-testid="distribution-selector">Distribution Selector</div>;
  mock.validateDistributionState = jest.fn(() => true);
  mock.distributionStateToObject = jest.fn(() => ({ type: "fixed", value: 100 }));
  mock.resetDistributionState = jest.fn();
  return mock;
});

jest.mock("../components/MetricSelector", () => () => (
  <div data-testid="metric-selector">Metric Selector</div>
));

describe("InvestmentType Component", () => {
  test("renders form elements correctly", () => {
    // Setup mock props structure as expected by component
    const props = {
      itIncomeDistribution: { type: "fixed", fixedValue: 200, metric: "percent" },
      itReturnDistribution: { type: "fixed", fixedValue: 0.07, metric: "percent" },
      investmentType: {
        name: "Stock Fund",
        description: "A diversified stock fund",
        expenseRatio: 0.05,
        taxability: true
      },
      newInvestmentType: {
        name: "Test Fund",
        description: "Test Description",
        expenseRatio: "0.03",
        taxability: "Taxable",
        expectedAnnualIncome: { isFixed: true, value: {} },
        expectedAnnualReturn: { isFixed: true, value: {} }
      },
      setNewInvestmentType: jest.fn(),
      investmentTypes: [],
      setInvestmentTypes: jest.fn()
    };

    // Render the component with props
    render(<CreateInvestmentType props={props} />);

    // Test that form elements are rendered
    expect(screen.getByText("Investment Type Management")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Description")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Expense Ratio")).toBeInTheDocument();
    expect(screen.getByText("Expected Annual Income")).toBeInTheDocument();
    expect(screen.getByText("Expected Annual Return")).toBeInTheDocument();
    expect(screen.getByText("Taxability")).toBeInTheDocument();
  });
});