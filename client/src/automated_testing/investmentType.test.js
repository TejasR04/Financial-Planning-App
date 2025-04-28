import { render, screen } from "@testing-library/react";
import { useNavigate } from "react-router-dom";
import CreateInvestmentType from "../components/InvestmentType";

// Mock react-router-dom
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual?.("react-router-dom") || {};
  return {
    ...actual,
    useNavigate: jest.fn(),
    useParams: jest.fn(() => ({ id: "123" })),
  };
});

test("renders InvestmentType details correctly", () => {
  const investmentType = {
    name: "Stock Fund",
    description: "A diversified stock fund",
    expenseRatio: 0.05,
    expectedAnnualIncome: { type: "fixed", fixedValue: 200, metric: "USD" },
    expectedAnnualReturn: {
      type: "fixed",
      fixedValue: 0.07,
      metric: "percent",
    },
    taxability: true,
  };

  render(<CreateInvestmentType investmentType={investmentType} />);

  // Assertions
  expect(screen.getByText("Stock Fund")).toBeInTheDocument();
});
