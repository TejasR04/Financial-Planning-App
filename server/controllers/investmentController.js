const express = require("express");
const router = express.Router();
const InvestmentType = require("../models/InvestmentType");

router.post("/InvestmentType", async (req, res) => {
  const {
    name,
    description,
    expenseRatio,
    expectedAnnualIncome,
    expectedAnnualReturn,
    taxability,
  } = req.body;
  console.log(req.body);

  try {
    const newInvestmentType = new InvestmentType({
      name,
      description,
      expenseRatio,
      expectedAnnualIncome,
      expectedAnnualReturn,
      taxability,
    });
    const savedInvestmentType = await newInvestmentType.save();
    res.status(201).json(savedInvestmentType);
  } catch (error) {
    res.status(500).json({ message: "Error saving investment type", error });
    console.error("Error saving investment type:", error.errors || error);
  }
});

module.exports = router;
