import { render, screen } from '@testing-library/react';
import { useNavigate, useParams } from 'react-router-dom';
import CreateScenario from '../components/Scenario';

// Mock react-router-dom
jest.mock('react-router-dom', () => {
    const actual = jest.requireActual?.('react-router-dom') || {};
    return {
      ...actual,
      useNavigate: jest.fn(),
      useParams: jest.fn(() => ({ id: '123' })),
    };
});  

test('renders Scenario details correctly', () => {
  const scenario = {
    name: 'Retirement Plan with Investments',
    maritalStatus: 'single',
    birthYear: 1980,
    lifeExpectancy: { type: 'fixed', value: 85 },
    financialGoal: 2000000,
    residenceState: 'NY',
    investments: ['investment1', 'investment2'],
  };

  render(<CreateScenario scenario={scenario} />);

  // Assertions
  expect(screen.getByText('Retirement Plan')).toBeInTheDocument();
});