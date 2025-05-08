import { render, screen, fireEvent } from "@testing-library/react";
import '@testing-library/jest-dom';

// Mock axios before any imports that might use it
jest.mock("axios", () => ({
  get: jest.fn(() => Promise.resolve({ data: [] })),
  post: jest.fn(() => Promise.resolve({ data: {} })),
  put: jest.fn(() => Promise.resolve())
}));

// Now it's safe to import EventSeries
import CreateEventSeries from "../components/EventSeries";

// Mock dependencies
jest.mock('bson', () => ({
  ObjectId: jest.fn(() => ({ toString: () => "mock-id-12345" }))
}));

jest.mock('../components/DistributionSelector', () => {
  const mockDistributionSelector = ({ state }) => (
    <div data-testid="distribution-selector">Distribution Selector</div>
  );
  mockDistributionSelector.validateDistributionState = jest.fn(() => true);
  mockDistributionSelector.distributionStateToObject = jest.fn(() => ({ type: "fixed", value: 100 }));
  mockDistributionSelector.resetDistributionState = jest.fn();
  mockDistributionSelector.createDistributionState = jest.fn(() => ({
    isFixed: true, 
    fixedValue: 100,
    distributionType: "normal",
    normalMean: 0,
    normalStdDev: 0
  }));
  return mockDistributionSelector;
});

jest.mock('../components/MetricSelector', () => ({ fixed, setFixed }) => (
  <div data-testid="metric-selector">
    Metric Selector
    <button onClick={() => setFixed(!fixed)}>Toggle Fixed</button>
  </div>
));

describe("EventSeries Component", () => {
  // Mock props
  const mockProps = {
    newEventSeries: {
      name: "",
      description: "",
      start: {
        type: "",
        distribution: null,
        event: null,
      },
      duration: null,
      type: "",
      incomeDetails: {
        initialAmount: "",
        expectedChange: {
          type: "fixed",
          value: {},
        },
        inflationAdjusted: false,
        userPercent: "",
        isSocialSecurity: false,
      },
      expenseDetails: {
        initialAmount: "",
        expectedChange: {
          type: "fixed",
          value: {},
        },
        inflationAdjusted: false,
        userPercent: "",
        isDiscretionary: false,
      },
      investDetails: {
        isGlidePath: false,
        strategy: [],
        fixedPercentages: [],
        glidePathStart: [],
        glidePathEnd: [],
        maximumCash: "",
      },
      rebalanceDetails: {
        isGlidePath: false,
        strategy: [],
        fixedPercentages: [],
      }
    },
    setNewEventSeries: jest.fn(),
    startYearDistribution: {},
    durationDistribution: {},
    eventSeries: [],
    setEventSeries: jest.fn(),
    investments: [
      { id: "inv1", name: "Investment 1", investmentType: "type1", taxStatus: "Taxable" },
      { id: "inv2", name: "Investment 2", investmentType: "type2", taxStatus: "Pre Tax Retirement" },
      { id: "inv3", name: "Investment 3", investmentType: "type3", taxStatus: "Taxable" }
    ],
    investmentTypes: [
      { _id: "type1", name: "Stock Fund" },
      { _id: "type2", name: "Bond Fund" },
      { _id: "type3", name: "Cash" }
    ],
    isMarried: true,
    incomeESExpectedChangeFixed: true,
    setIncomeESExpectedChangeFixed: jest.fn(),
    incomeESExpectedChangeDistribution: {},
    expenseESExpectedChangeFixed: true,
    setExpenseESExpectedChangeFixed: jest.fn(),
    expenseESExpectedChangeDistribution: {}
  };

  test("renders event series form elements correctly", () => {
    render(<CreateEventSeries props={mockProps} />);
    
    // Check header
    expect(screen.getByText("Event Series Management")).toBeInTheDocument();
    
    // Check basic form fields
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Description (Optional)")).toBeInTheDocument();
    expect(screen.getAllByText("Start Type")[0]).toBeInTheDocument();
    expect(screen.getByText("Duration")).toBeInTheDocument();
    expect(screen.getByText("Select Event Series Type")).toBeInTheDocument();
    
    // Check add button
    expect(screen.getByText("Add Event Series")).toBeInTheDocument();
    
    // Check event series list heading
    expect(screen.getByText("Your Event Series")).toBeInTheDocument();
    expect(screen.getByText("No event series added yet.")).toBeInTheDocument();
  });

  test("handles name and description input", () => {
    render(<CreateEventSeries props={mockProps} />);
    
    const nameInput = screen.getAllByRole("textbox")[0];
    const descriptionInput = screen.getAllByRole("textbox")[1];
    
    fireEvent.change(nameInput, { target: { value: "Retirement Income" } });
    fireEvent.change(descriptionInput, { target: { value: "Monthly retirement benefits" } });
    
    // Verify setNewEventSeries was called with updated values
    expect(mockProps.setNewEventSeries).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Retirement Income"
      })
    );
    expect(mockProps.setNewEventSeries).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Monthly retirement benefits"
      })
    );
  });

  test("shows income form when income event type is selected", () => {
    const incomeProps = {
      ...mockProps,
      newEventSeries: {
        ...mockProps.newEventSeries,
        type: "IncomeEventSeries"
      }
    };
    
    render(<CreateEventSeries props={incomeProps} />);
    
    expect(screen.getByText("Income Series Fields")).toBeInTheDocument();
    expect(screen.getByText("Initial Amount")).toBeInTheDocument();
    expect(screen.getByText("Expected Annual Change")).toBeInTheDocument();
    expect(screen.getByText("Inflation Adjusted")).toBeInTheDocument();
    expect(screen.getByText("Is Social Security")).toBeInTheDocument();
  });

  test("shows expense form when expense event type is selected", () => {
    const expenseProps = {
      ...mockProps,
      newEventSeries: {
        ...mockProps.newEventSeries,
        type: "ExpenseEventSeries"
      }
    };
    
    render(<CreateEventSeries props={expenseProps} />);
    
    expect(screen.getByText("Expense Series Fields")).toBeInTheDocument();
    expect(screen.getByText("Initial Amount")).toBeInTheDocument();
    expect(screen.getByText("Expected Annual Change")).toBeInTheDocument();
    expect(screen.getByText("Inflation Adjusted")).toBeInTheDocument();
    expect(screen.getByText("Discretionary")).toBeInTheDocument();
  });

  test("shows invest form when invest event type is selected", () => {
    const investProps = {
      ...mockProps,
      newEventSeries: {
        ...mockProps.newEventSeries,
        type: "InvestEventSeries"
      }
    };
    
    render(<CreateEventSeries props={investProps} />);
    
    expect(screen.getByText("Invest Series Field")).toBeInTheDocument();
    expect(screen.getByText("Select Investments (Non-Pre-Tax Accounts)")).toBeInTheDocument();
    expect(screen.getByText("Use Glide Path")).toBeInTheDocument();
    expect(screen.getByText("Maximum Cash")).toBeInTheDocument();
    // Should display the non-pre-tax investments
    expect(screen.getByText("Stock Fund")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
    // Should not display pre-tax investments
    expect(screen.queryByText("Bond Fund")).not.toBeInTheDocument();
  });

  test("shows rebalance form when rebalance event type is selected", () => {
    const rebalanceProps = {
      ...mockProps,
      newEventSeries: {
        ...mockProps.newEventSeries,
        type: "RebalanceEventSeries"
      }
    };
    
    render(<CreateEventSeries props={rebalanceProps} />);
    
    expect(screen.getByText("Rebalance Series Fields")).toBeInTheDocument();
    expect(screen.getByText("Select Investments (Non-Pre-Tax Accounts)")).toBeInTheDocument();
    expect(screen.getByText("Fixed Percentages for Selected Investments")).toBeInTheDocument();
  });

  test("calls event handlers when form inputs change", () => {
    render(<CreateEventSeries props={mockProps} />);
    
    // Test name input
    const nameInput = screen.getAllByRole("textbox")[0];
    fireEvent.change(nameInput, { target: { value: "Retirement Income" } });
    
    // Verify handler called with correct value
    expect(mockProps.setNewEventSeries).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Retirement Income"
      })
    );
  });

  test("displays and removes event series from list", () => {
    const eventSeriesListProps = {
      ...mockProps,
      eventSeries: [
        {
          _id: "es1",
          name: "Retirement Income",
          type: "IncomeEventSeries",
          start: { type: "Distribution" }
        },
        {
          _id: "es2",
          name: "Housing Expense",
          type: "ExpenseEventSeries",
          start: { type: "Distribution" }
        }
      ]
    };
    
    render(<CreateEventSeries props={eventSeriesListProps} />);
    
    // Check if event series are displayed
    expect(screen.getByText("Retirement Income")).toBeInTheDocument();
    expect(screen.getByText("Housing Expense")).toBeInTheDocument();
    
    // Check if type information is displayed
    expect(screen.getByText("Type: IncomeEventSeries - Start: Distribution")).toBeInTheDocument();
    
    // Remove the first event series
    const removeButtons = screen.getAllByText("Remove");
    fireEvent.click(removeButtons[0]);
    
    // Check if setEventSeries was called with filtered list
    expect(mockProps.setEventSeries).toHaveBeenCalled();
  });
});