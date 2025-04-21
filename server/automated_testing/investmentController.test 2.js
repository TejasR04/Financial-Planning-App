const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');

describe('POST /test/InvestmentType', () => {
  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('should create and return the investment type', async () => {
    const response = await request(app)
      .post('/test/InvestmentType')
      .send({
        name: 'Test Fund',
        description: 'A test investment',
        expenseRatio: 0.1,
        expectedAnnualIncome: {
          value: { type: 'fixed', fixedValue: 100 }, 
          metric: 'fixed',
        },
        expectedAnnualReturn: {
          value: { type: 'fixed', fixedValue: 0.08 }, 
          metric: 'percent', 
        },
        taxability: false,
      });

    console.log('Response body:', response.body); 
    expect(response.status).toBe(201);
    expect(response.body.name).toBe('Test Fund');
  });
});