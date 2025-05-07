const Scenario = require("./models/Scenario");
const mongoose = require("mongoose");

// Define a simple model for the federal_taxes collection
const FederalTaxSchema = new mongoose.Schema({}, { strict: false });
const FederalTax = mongoose.model("federal_taxes", FederalTaxSchema);
const RMDTableSchema = new mongoose.Schema({}, { strict: false });
const RMDTable = mongoose.model("rmd_tables", RMDTableSchema);

// SOURCE: https://stackoverflow.com/questions/25582882/javascript-math-random-normal-distribution-gaussian-bell-curve
// using Box-Muller transform
function getNormalDistributionValue(mean, stdDev) {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdDev + mean;
}

function getUniformDistributionValue(lower, upper) {
  return Math.random() * (upper - lower) + lower;
}

function getDistributionValue(distribution) {
  if (distribution.type === "fixed") return distribution.value;
  else if (distribution.type === "normal")
    return getNormalDistributionValue(distribution.mean, distribution.stdev);
  else if (distribution.type === "uniform")
    return getUniformDistributionValue(distribution.lower, distribution.upper);
  else throw new Error(`Unknown distribution type: ${distribution.type}`);
}

// function getDistributionValue(distribution) {
//   let value;
//   if (distribution.type === "fixed") value = distribution.value;
//   else if (distribution.type === "normal")
//     value = getNormalDistributionValue(distribution.mean, distribution.stdev);
//   else if (distribution.type === "uniform")
//     value = getUniformDistributionValue(distribution.lower, distribution.upper);
//   else throw new Error(`Unknown distribution type: ${distribution.type}`);
//   console.log(`[Random] ${distribution.type}:`, value, distribution);
//   return value;
// }

function getTotalAssets(scenario) {
  return Object.values(scenario.cache.investments).reduce(
    (sum, inv) => sum + (inv.value || 0),
    0
  );
}

// TODO: tax data
// TODO: allow for changes to values according to the explorers
async function initiateSimulation(scenarioId) {
  const scenario = await Scenario.findById(scenarioId);

  scenario.cache = {
    eventSeries: {},
    investments: {},
    investmentTypes: {},
    taxData: await loadTaxData(),
  };

  for (const eventseries of scenario.eventSeries) {
    if (eventseries.start.type === "Distribution") {
      scenario.cache.eventSeries[eventseries._id] = {
        start: getDistributionValue(eventseries.start.distribution),
        duration: getDistributionValue(eventseries.duration),
      };
    } else {
      scenario.cache.eventSeries[eventseries._id] = {
        duration: getDistributionValue(eventseries.duration),
        start: null,
      };
    }
    if (
      eventseries.type === "IncomeEventSeries" ||
      eventseries.type === "ExpenseEventSeries"
    ) {
      scenario.cache.eventSeries[eventseries._id].currentAmount =
        eventseries.specifications.initialAmount;
    }
    // figure out initialization of invest/rebalance event series
  }
  for (const eventseries of scenario.eventSeries) {
    if (eventseries.start.type === "EventStart") {
      const referencedId = eventseries.start.event;
      if (scenario.cache.eventSeries[referencedId] && 
          scenario.cache.eventSeries[referencedId].start !== null) {
        scenario.cache.eventSeries[eventseries._id].start = 
          scenario.cache.eventSeries[referencedId].start;
      } else {
        console.warn(`Referenced event series ${referencedId} not found or has no start value`);
        scenario.cache.eventSeries[eventseries._id].start = new Date().getFullYear();
      }
    } else if (eventseries.start.type === "EventEnd") {
      const referencedId = eventseries.start.event;
      if (scenario.cache.eventSeries[referencedId] && 
          scenario.cache.eventSeries[referencedId].start !== null) {
        scenario.cache.eventSeries[eventseries._id].start = 
          scenario.cache.eventSeries[referencedId].start + 
          scenario.cache.eventSeries[referencedId].duration;
      } else {
        console.warn(`Referenced event series ${referencedId} not found or has no start value`);
        scenario.cache.eventSeries[eventseries._id].start = new Date().getFullYear();
      }
    }
  }

  // round start years to avoid decimal years
  for (const eventSeriesId in scenario.cache.eventSeries) {
    if (scenario.cache.eventSeries[eventSeriesId].start !== null) {
      scenario.cache.eventSeries[eventSeriesId].start = Math.round(
        scenario.cache.eventSeries[eventSeriesId].start
      );
    }
  }
  for (investment of scenario.investments) {
    scenario.cache.investments[investment._id] = {
      value: investment.value,
      previousValue: investment.value,
    };
  }
  for (investmentType of scenario.investmentTypes) {
    scenario.cache.investmentTypes[investmentType._id] = {};
  }

  scenario.cache.startYear = new Date().getFullYear();
  scenario.cache.year = scenario.cache.startYear;

  scenario.cache.lifeExpectancy = Math.round(getDistributionValue(scenario.lifeExpectancy));
  scenario.cache.deathYear = scenario.birthYear + scenario.cache.lifeExpectancy;
  if (scenario.maritalStatus === "married") {
    scenario.cache.spouseLifeExpectancy = Math.round(getDistributionValue(
      scenario.spouseLifeExpectancy
    ));
    scenario.cache.spouseDeathYear =
      scenario.spouseBirthYear + scenario.cache.spouseLifeExpectancy;
  }

  // arbitrary value as default
  scenario.cache.afterTaxContributionLimit = (scenario.afterTaxContributionLimit || 6000);
  scenario.cache.currYearIncome = 0;
  scenario.cache.currYearSS = 0;
  scenario.cache.currYearGains = 0;
  scenario.cache.prevYearIncome = 0;
  scenario.cache.prevYearSS = 0;
  scenario.cache.prevYearGains = 0;
  scenario.cache.currYearEarlyWithdrawals = 0;
  scenario.cache.prevYearEarlyWithdrawals = 0;

  return scenario;
}

function eventSeriesInRange(scenario, eventseries) {
  const start = scenario.cache.eventSeries[eventseries._id].start;
  const duration = scenario.cache.eventSeries[eventseries._id].duration;
  const year = scenario.cache.year;
  return year >= start && year < start + duration;
}

async function step1_preliminaries(scenario) {
  const inflationRate = getDistributionValue(scenario.inflationAssumption);
  scenario.cache.inflationRate = inflationRate > 1 ? inflationRate / 100 : inflationRate;
  console.log("inflation rate: ", scenario.cache.inflationRate)
  await updateTaxDataForYear(scenario);
  for (eventseries of scenario.eventSeries) {
    if (eventseries.type === "IncomeEventSeries" || eventseries.type === "ExpenseEventSeries") {
      scenario.cache.eventSeries[eventseries._id].expectedChange = {
        type: eventseries.specifications.expectedChange.type,
        value: getDistributionValue(eventseries.specifications.expectedChange.value),
      };
      if (eventseries.specifications.expectedChange.type === "percent") {
        scenario.cache.eventSeries[eventseries._id].expectedChange.value;
      }
    }
  }
  for (investmentType of scenario.investmentTypes) {
    scenario.cache.investmentTypes[investmentType._id].expectedAnnualIncome =
      getDistributionValue(investmentType.expectedAnnualIncome.value);
    scenario.cache.investmentTypes[investmentType._id].expectedAnnualReturn =
      getDistributionValue(investmentType.expectedAnnualReturn.value);
  }
  scenario.cache.afterTaxContributionLimit =
    scenario.cache.afterTaxContributionLimit *
    (1 + scenario.cache.inflationRate);
  console.log("after tax contribution limit: ", scenario.cache.afterTaxContributionLimit);
}

async function loadTaxData() {
  const baseTaxData = await FederalTax.findOne({ year: 2024 });
  if (!baseTaxData) {
    console.error("Base tax data for 2024 not found in database");
    return null;
  }
  return baseTaxData;
}

function adjustTaxDataForInflation(taxData, inflationRate) {
  if (!taxData) return null;
  const updatedTaxData = JSON.parse(JSON.stringify(taxData));
  updatedTaxData.year = taxData.year + 1;
  if (updatedTaxData.income_tax_rates) {
    if (updatedTaxData.income_tax_rates.single) {
      updatedTaxData.income_tax_rates.single.forEach((bracket) => {
        bracket.min_income = Math.round(
          bracket.min_income * (1 + inflationRate)
        );
        if (bracket.max_income) {
          bracket.max_income = Math.round(
            bracket.max_income * (1 + inflationRate)
          );
        }
      });
    }
    if (updatedTaxData.income_tax_rates.married_filing_jointly) {
      updatedTaxData.income_tax_rates.married_filing_jointly.forEach(
        (bracket) => {
          bracket.min_income = Math.round(
            bracket.min_income * (1 + inflationRate)
          );
          if (bracket.max_income) {
            bracket.max_income = Math.round(
              bracket.max_income * (1 + inflationRate)
            );
          }
        }
      );
    }
  }
  if (updatedTaxData.standard_deductions) {
    if (updatedTaxData.standard_deductions.single) {
      updatedTaxData.standard_deductions.single = Math.round(
        updatedTaxData.standard_deductions.single * (1 + inflationRate)
      );
    }
    if (updatedTaxData.standard_deductions.married_filing_jointly) {
      updatedTaxData.standard_deductions.married_filing_jointly = Math.round(
        updatedTaxData.standard_deductions.married_filing_jointly *
          (1 + inflationRate)
      );
    }
  }
  if (updatedTaxData.capital_gains) {
    if (updatedTaxData.capital_gains.single) {
      updatedTaxData.capital_gains.single.forEach((bracket) => {
        bracket.min_income = Math.round(
          bracket.min_income * (1 + inflationRate)
        );
        if (bracket.max_income) {
          bracket.max_income = Math.round(
            bracket.max_income * (1 + inflationRate)
          );
        }
      });
    }
    if (updatedTaxData.capital_gains.married_filing_jointly) {
      updatedTaxData.capital_gains.married_filing_jointly.forEach((bracket) => {
        bracket.min_income = Math.round(
          bracket.min_income * (1 + inflationRate)
        );
        if (bracket.max_income) {
          bracket.max_income = Math.round(
            bracket.max_income * (1 + inflationRate)
          );
        }
      });
    }
  }
  return updatedTaxData;
}

async function updateTaxDataForYear(scenario) {
  const currentYear = scenario.cache.year;
  const prevYear = currentYear - 1;
  if (prevYear <= 2024) {
    if (!scenario.cache.taxData || scenario.cache.taxData.year !== 2024) {
      console.log("Loading 2024 tax data from database");
      scenario.cache.taxData = await loadTaxData();
    }
    return;
  }
  if (scenario.cache.taxData && scenario.cache.taxData.year === prevYear) {
    return; 
  }
  let taxData = await loadTaxData();
  let currentTaxYear = 2024;
  while (currentTaxYear < prevYear) {
    taxData = adjustTaxDataForInflation(taxData, scenario.cache.inflationRate);
    currentTaxYear++;
    console.log(`Calculated tax data for year ${currentTaxYear}`);
  }
  scenario.cache.taxData = taxData;
}

function getCashInvestment(scenario) {
  const cashType = scenario.investmentTypes.find(
    (type) => type.name === "cash"
  );

  const cashInvestment = scenario.investments.find(
    (inv) => inv.investmentType.toString() === cashType._id.toString()
  );

  return cashInvestment;
}

function step2_income(scenario, output) {
  for (eventseries of scenario.eventSeries) {
    if (eventseries.type !== "IncomeEventSeries") {
      continue;
    }
    // a update the amount with the annual change
    if (eventSeriesInRange(scenario, eventseries)) {
      if (scenario.cache.year !== scenario.cache.startYear) {
        if (scenario.cache.eventSeries[eventseries._id].expectedChange.type === "fixed") {
          scenario.cache.eventSeries[eventseries._id].currentAmount += Number(scenario.cache.eventSeries[eventseries._id].expectedChange.value);
        } else {
          scenario.cache.eventSeries[eventseries._id].currentAmount *= (1 + Number(scenario.cache.eventSeries[eventseries._id].expectedChange.value)/100);
        }
      }
    }
    // b adjust for inflation
    if (eventseries.specifications.inflationAdjusted) {
      scenario.cache.eventSeries[eventseries._id].currentAmount *=
        (1 + scenario.cache.inflationRate);
    }

    currentAmount = Number(scenario.cache.eventSeries[eventseries._id].currentAmount);
    // c remove portion if user or spouse is dead
    if (scenario.maritalStatus === "married") {
      if (scenario.cache.year > scenario.cache.deathYear) {
        currentAmount *= 1 - eventseries.specifications.userPercent;
      }
      if (scenario.cache.year > scenario.cache.spouseDeathYear) {
        currentAmount *= eventseries.specifications.userPercent;
      }
    }

    // d add to to cash investment
    let cashid = getCashInvestment(scenario)._id;
    scenario.cache.investments[cashid].value += currentAmount;
    // e update current year income
    scenario.cache.currYearIncome += currentAmount;

    // if currYearIncome is NaN, set to prevYearIncome
    if (!isFinite(scenario.cache.currYearIncome)) {
      scenario.cache.currYearIncome = scenario.cache.prevYearIncome || 0;
    }

    // update current year ss if applicable
    if (eventseries.specifications.isSocialSecurity) {
      scenario.cache.currYearSS += currentAmount;
    }
  }
}

async function step3_rmd(scenario, output) {
  let currentYear = scenario.cache.year;
  if (!scenario.rmdStrategy) {
    console.log("No RMD strategy defined");
    return;
  }
  if (currentYear - scenario.birthYear < 74) {
    console.log("Not old enough for RMD");
    return;
  }
  //checking that this step should be run
  // returns a new array that contains the pre-tax investments from the previous year
  const previousYearPreTax = scenario.investments.filter((investment) => {
    return investment.taxStatus === "Pre Tax Retirement";
  });
  hasPositiveInvestment = previousYearPreTax.some((i) => i > 0);
  if (!(currentYear - scenario.birthYear >= 74) || !hasPositiveInvestment) {
    return;
  }

  // b and c
  // TO DO: scrape divisor from RMD table based on the user's age
  let distributionPeriod;
  try {
    const rmdTable = await RMDTable.findOne({ year: 2025 });
    if (rmdTable) {
      ageEntry = rmdTable.rmd_table.find(
        (e) => e.age === currentYear - scenario.birthYear
      );
      if (ageEntry) {
        distributionPeriod = ageEntry.distribution_period;
      } else {
        console.error("Not old enough for RMD");
        distributionPeriod = 26.5; // default value
      }
    } else {
      console.error("RMD table not found for year 2025");
      distributionPeriod = 26.5;
    }
  } catch (error) {
    console.error(error);
    distributionPeriod = 26.5;
  }
  let sumInvestments = 0;

  for (investment of previousYearPreTax) {
    sumInvestments += scenario.cache.investments[investment._id].value;
  }

  // d
  rmd = sumInvestments / distributionPeriod;
  // e
  scenario.cache.currYearIncome += rmd;

  // TODO: populate rmd strategy in initiate simulation
  for (source of scenario.rmdStrategy) {
    const sourceCache = scenario.cache.investments[source._id];
    if (!sourceCache || sourceCache.currentValue <= 0) {
      continue;
    }

    const transferAmount = Math.min(sourceCache.value, rmd);
    sourceCache.currentValue -= transferAmount;
    rmd -= transferAmount;

    let target = scenario.investments.find(
      (inv) =>
        inv.investmentType.toString() === source.investmentType.toString() &&
        inv.taxStatus === "Non Retirement"
    );

    if (!target) {
      target = {
        _id: `generated-${Date.now()}-${Math.random()}`, // fake ID for new object
        investmentType: source.investmentType,
        taxStatus: "Non Retirement",
        value: 0,
      };
      scenario.investments.push(target);
      scenario.cache.investments[target._id] = {
        value: 0,
        previousValue: 0,
      };
    }

    scenario.cache.investments[target._id].currentValue += transferAmount;

    if (rmd <= 0) {
      break;
    }
  }
}

function getInvestmentType(scenario, id) {
  let investmentType = null;
  for (it of scenario.investmentTypes) {
    if (it._id.equals(investment.investmentType)) {
      investmentType = it;
      break;
    }
  }
  return investmentType;
}

// TODO: figure out tax
function step4_updateInvestments(scenario, output) {
  for (investment of scenario.investments) {
    let investmentType = getInvestmentType(scenario, investment.investmentType);

    if (!investmentType) continue;
    let investmentTypeCache = scenario.cache.investmentTypes[investment.investmentType];
    if (!investmentTypeCache) {
      console.log("No investmentTypeCache for", investment.investmentType);
      continue;
    }
    let investmentCache = scenario.cache.investments[investment._id];
    if (!investmentCache) {
      console.log("No investmentCache for", investment._id);
      continue;
    }

    const expectedIncomeType = investmentType.expectedAnnualIncome.metric; // "fixed" or "percent"
    const expectedIncomeValue = investmentTypeCache.expectedAnnualIncome;
    let generatedIncome;

    // a calculate generated income
    if (expectedIncomeType === "fixed") {
      generatedIncome = expectedIncomeValue
    } else {
      generatedIncome = (expectedIncomeValue * investmentCache.value) / 100;
    }

    // b update current year income
    if (investment.taxStatus === "Non Retirement" && investmentType.taxability) {
      scenario.cache.currYearIncome += generatedIncome;
    }

    // if currYearIncome is NaN, set to prevYearIncome
    if (!isFinite(scenario.cache.currYearIncome)) {
      scenario.cache.currYearIncome = scenario.cache.prevYearIncome || 0;
    }

    // d calculate return
    if (investmentType.expectedAnnualReturn.metric === "fixed") {
      investmentCache.value += investmentTypeCache.expectedAnnualReturn;
    } else {
      investmentCache.value *= (1 + investmentTypeCache.expectedAnnualReturn / 100);
    }

    // c add income to value
    investmentCache.value += generatedIncome;

    // if investmentCache is NaN, set to 0
    if (!isFinite(investmentCache.value)) {
      investmentCache.value = 0;
    }

    // e calculate expenses
    let expense = ((investmentType.expenseRatio / 100) * (investmentCache.value - investmentCache.previousValue)) / 2;

    investmentCache.value -= expense;

    // if investmentCache is NaN, set to 0
    if (!isFinite(investmentCache.value)) {
      investmentCache.value = 0;
    }
  }
}

async function step5_roth_optimizer(scenario, output) {
  if (!scenario.rothConversionOpt) return;
  const currentAge = scenario.cache.year - scenario.birthYear;
  if (currentAge < scenario.rothStartAge || currentAge > scenario.rothEndAge) {
    console.log("[RothOptimizer] Not in Roth conversion age range.");
    return;
  }
  console.log("[RothOptimizer] --- step5_roth_optimizer START ---");
  console.log("[RothOptimizer] scenario.cache:", {
    currYearIncome: scenario.cache.currYearIncome,
    currYearSS: scenario.cache.currYearSS,
    year: scenario.cache.year,
    maritalStatus: scenario.maritalStatus,
  });
  const curYearFedTaxableIncome =
    scenario.cache.currYearIncome - 0.15 * scenario.cache.currYearSS;
  console.log(
    "[RothOptimizer] curYearFedTaxableIncome:",
    curYearFedTaxableIncome
  );
  const year = scenario.cache.year;
  const fedTaxDoc = scenario.cache.taxData
  if (!fedTaxDoc || !fedTaxDoc.income_tax_rates) {
    console.log(
      "[RothOptimizer] No federal tax doc or income_tax_rate found for year",
      year
    );
    return;
  }
  const brackets =
    fedTaxDoc.income_tax_rates?.single || fedTaxDoc.income_tax_rates;
  let bracket = null;
  for (let b of brackets) {
    if (
      curYearFedTaxableIncome >= b.lower &&
      curYearFedTaxableIncome < b.upper
    ) {
      bracket = b;
      break;
    }
  }
  console.log("[RothOptimizer] Found bracket:", bracket);
  if (!bracket) return;
  const u = bracket.upper;
  const standardDeduction =
    scenario.maritalStatus === "married"
      ? fedTaxDoc.standard_deductions?.married_filing_jointly || 0
      : fedTaxDoc.standard_deductions?.single || 0;
  console.log("[RothOptimizer] standardDeduction:", standardDeduction);
  let rc = u - (curYearFedTaxableIncome - standardDeduction);
  if (rc <= 0) {
    console.log("[RothOptimizer] rc <= 0, skipping conversion. rc:", rc);
    return;
  }
  console.log("[RothOptimizer] Roth conversion amount rc:", rc);

  let remaining = rc;
  for (let invId of scenario.rothConversionStrategy || []) {
    let inv = scenario.investments.find((i) => i._id.equals(invId));
    let invCache = scenario.cache.investments[inv._id];
    if (!inv || inv.taxStatus === "After Tax Retirement") continue;
    let transferAmount = Math.min(invCache.value, remaining);
    console.log(
      "[RothOptimizer] Transferring",
      transferAmount,
      "from investment",
      inv._id.toString(),
      "to After Tax Retirement"
    );
    invCache.value -= transferAmount;
    let afterTaxInv = scenario.investments.find(
      (i) =>
        i.investmentType.equals(inv.investmentType) &&
        i.taxStatus === "After Tax Retirement"
    );
    if (!afterTaxInv) {
      afterTaxInv = {
        _id: new mongoose.Types.ObjectId(),
        investmentType: inv.investmentType,
        value: 0,
        taxStatus: "After Tax Retirement",
      };
      scenario.investments.push(afterTaxInv);
      console.log(
        "[RothOptimizer] Created new after-tax investment:",
        afterTaxInv._id.toString()
      );
    }
    afterTaxInv.value += transferAmount;
    remaining -= transferAmount;
    if (remaining <= 0) break;
  }

  scenario.cache.currYearIncome += rc;
  console.log(
    "[RothOptimizer] Updated scenario.cache.currYearIncome:",
    scenario.cache.currYearIncome
  );
  console.log("[RothOptimizer] --- step5_roth_optimizer END ---");
}

async function step6_nondiscretionary(scenario, output) {
  const year = scenario.cache.year;

  // fed taxes
  const fedTaxDoc = scenario.cache.taxData;
  if (!fedTaxDoc || !fedTaxDoc.income_tax_rates) {
    console.log("[Nondiscretionary] No federal tax doc found for year", year - 1);
    return;
  }

  const prevYearIncome = scenario.cache.prevYearIncome || 0;
  const prevYearSS = scenario.cache.prevYearSS || 0;
  const taxableIncome = prevYearIncome - 0.15 * prevYearSS;

  let standardDeduction, brackets;
  if (scenario.maritalStatus === "married") {
    standardDeduction = fedTaxDoc.standard_deductions?.married_filing_jointly || 0;
    brackets = fedTaxDoc.income_tax_rates.married_filing_jointly || fedTaxDoc.income_tax_rates.single;
  } else {
    standardDeduction = fedTaxDoc.standard_deductions?.single || 0;
    brackets = fedTaxDoc.income_tax_rates.single;
  }

  let federalIncomeTax = 0;
  let remainingIncome = Math.max(0, taxableIncome - standardDeduction);

  // Calculate tax by bracket
  for (let bracket of brackets) {
    if (remainingIncome <= 0) break;

    const bracketRange = (bracket.max_income === Infinity)
      ? remainingIncome
      : bracket.max_income - bracket.min_income + 1;
    
    const taxableInBracket = Math.min(remainingIncome, bracketRange);
    federalIncomeTax += taxableInBracket * (bracket.rate / 100);
    remainingIncome -= taxableInBracket;
  }

  // b calculate capital gains tax
  const prevYearGains = scenario.cache.prevYearGains;
  let capitalGainsTax = 0;
  if (prevYearGains > 0) {
    let capitalGainsBrackets;
    if (scenario.maritalStatus === "married") {
      capitalGainsBrackets = fedTaxDoc.capital_gains.married_filing_jointly;
    } else {
      capitalGainsBrackets = fedTaxDoc.capital_gains.single;
    }

    const inflationRate = scenario.cache.inflationRate;
    const adjustedBrackets = capitalGainsBrackets.map(bracket => ({
      ...bracket,
      min_income: bracket.min_income * (1+inflationRate),
      max_income: bracket.max_income ? bracket.max_income * (1+inflationRate) : bracket.max_income,
    }))

    let applicableBracket = adjustedBrackets.find(bracket =>
      prevYearIncome >= bracket.min_income &&
      (bracket.max_income === undefined || prevYearIncome <= bracket.max_income)
    );
    
    const capitalGainsRate = applicableBracket ? applicableBracket.rate / 100 : 0;
    capitalGainsTax = prevYearGains * capitalGainsRate;
  }

  // c early withdrawal tax
  let earlyWithdrawalTax = 0;
  if (scenario.cache.prevYearEarlyWithdrawals && scenario.cache.prevYearEarlyWithdrawals > 0) {
    // 10% penalty on early withdrawals
    earlyWithdrawalTax = scenario.cache.prevYearEarlyWithdrawals * 0.1;
  }

  // TODO: state tax
  const stateIncomeTaxRate = 0.05;
  const stateIncomeTax = taxableIncome * stateIncomeTaxRate;
  const totalTax = federalIncomeTax + capitalGainsTax + earlyWithdrawalTax + stateIncomeTax;

  // d calculate total payment amount
  let nonDiscretionaryExpenses = 0;
  for (const eventseries of scenario.eventSeries) {
    if (eventseries.type !== "ExpenseEventSeries" || eventseries.specifications.isDiscretionary || !eventSeriesInRange(scenario, eventseries)) {
      continue;
    }

    let currentAmount = scenario.cache.eventSeries[eventseries._id].currentAmount;

    if (eventseries.specifications.inflationAdjusted) {
      currentAmount *= (1 + scenario.cache.inflationRate);
    }

    if (scenario.maritalStatus === "married") {
      if (scenario.cache.year > scenario.cache.deathYear) {
        currentAmount *= 1 - (eventseries.specifications.userPercent || 1);
      }
      if (scenario.cache.year > scenario.cache.spouseDeathYear) {
        currentAmount *= (eventseries.specifications.userPercent || 1);
      }
    }

    // update the current amount
    scenario.cache.eventSeries[eventseries._id].currentAmount = currentAmount;
    nonDiscretionaryExpenses += currentAmount;
  }

  // calculate total payment amount and handle withdrawals
  const totalPaymentAmount = nonDiscretionaryExpenses + totalTax;
  const cashInvestment = getCashInvestment(scenario);
  let cashValue = scenario.cache.investments[cashInvestment._id].value;
  let withdrawalNeeded = Math.max(0, totalPaymentAmount - cashValue);

  // add to output object
  output.totalExpenses += Number(totalPaymentAmount);

  // Pay what we can from cash
  scenario.cache.investments[cashInvestment._id].value = Math.max(0, cashValue - totalPaymentAmount);

  // If we need more funds, sell investments
  if (withdrawalNeeded > 0) {
    // Check if we have a withdrawalStrategy, if not, use all investments in order
    const withdrawalStrategy =
      scenario.withdrawalStrategy ||
      scenario.investments
        .map((inv) => inv._id)
        .filter((id) => id !== cashInvestment._id);

    let remainingWithdrawal = withdrawalNeeded;

    for (const invId of withdrawalStrategy) {
      if (remainingWithdrawal <= 0) break;

      const inv = scenario.investments.find((i) => i._id.toString() === (invId).toString());
      if (!inv || inv._id.equals(cashInvestment._id)) continue;

      const invCache = scenario.cache.investments[inv._id];
      if (!invCache || invCache.value <= 0) continue;

      const withdrawAmount = Math.min(invCache.value, remainingWithdrawal);

      if (!invCache.purchasePrice) {
        invCache.purchasePrice = invCache.previousValue;
      }

      const fraction = withdrawAmount / invCache.value;

      if (inv.taxStatus === "Non Retirement") {
        const gain = withdrawAmount - fraction * invCache.purchasePrice;
        scenario.cache.currYearGains += gain;
        invCache.purchasePrice = (1 - fraction) * invCache.purchasePrice;
      }

      // if this is a pretax retirement account, it counts as income
      if (inv.taxStatus === "Pre Tax Retirement") {
        scenario.cache.currYearIncome += withdrawAmount;
      }

      // early withdrawal penalties
      const currentAge = year - scenario.birthYear;
      if ((inv.taxStatus === "Pre Tax Retirement" || inv.taxStatus === "After Tax Retirement") && currentAge < 59.5) {
        scenario.cache.currYearEarlyWithdrawals = (scenario.cache.currYearEarlyWithdrawals || 0) + withdrawAmount;
      }

      invCache.value -= withdrawAmount;
      remainingWithdrawal -= withdrawAmount;
    }

    output.taxes.federalIncomeTax = federalIncomeTax;
    output.taxes.capitalGainsTax = capitalGainsTax;
    output.taxes.earlyWithdrawalTax = earlyWithdrawalTax;
    output.taxes.stateIncomeTax = stateIncomeTax;
    output.taxes.totalTax = totalTax;

    // If we couldn't cover all expenses, log a warning
    if (remainingWithdrawal > 0) {
      console.warn(
        `[Nondiscretionary] Unable to cover all expenses: $${remainingWithdrawal} remains unpaid`
      );
    }
  }
}

async function step7_discretionary(scenario, output) {
  const year = scenario.cache.year;

  // fed taxes
  const fedTaxDoc = scenario.cache.taxData;
  if (!fedTaxDoc || !fedTaxDoc.income_tax_rates) {
    console.log("[Nondiscretionary] No federal tax doc found for year", year - 1);
    return;
  }

  const prevYearIncome = scenario.cache.prevYearIncome || 0;
  const prevYearSS = scenario.cache.prevYearSS || 0;
  const taxableIncome = prevYearIncome - 0.15 * prevYearSS;

  let standardDeduction, brackets;
  if (scenario.maritalStatus === "married") {
    standardDeduction = fedTaxDoc.standard_deductions?.married_filing_jointly || 0;
    brackets = fedTaxDoc.income_tax_rates.married_filing_jointly || fedTaxDoc.income_tax_rates.single;
  } else {
    standardDeduction = fedTaxDoc.standard_deductions?.single || 0;
    brackets = fedTaxDoc.income_tax_rates.single;
  }

  let federalIncomeTax = 0;
  let remainingIncome = Math.max(0, taxableIncome - standardDeduction);

  // Calculate tax by bracket
  for (let bracket of brackets) {
    if (remainingIncome <= 0) break;

    const bracketRange = (bracket.max_income === Infinity)
      ? remainingIncome
      : bracket.max_income - bracket.min_income + 1;
    
    const taxableInBracket = Math.min(remainingIncome, bracketRange);
    federalIncomeTax += taxableInBracket * (bracket.rate / 100);
    remainingIncome -= taxableInBracket;
  }

  // b calculate capital gains tax
  const prevYearGains = scenario.cache.prevYearGains;
  let capitalGainsTax = 0;
  if (prevYearGains > 0) {
    let capitalGainsBrackets;
    if (scenario.maritalStatus === "married") {
      capitalGainsBrackets = fedTaxDoc.capital_gains.married_filing_jointly;
    } else {
      capitalGainsBrackets = fedTaxDoc.capital_gains.single;
    }

    const inflationRate = scenario.cache.inflationRate;
    const adjustedBrackets = capitalGainsBrackets.map(bracket => ({
      ...bracket,
      min_income: bracket.min_income * (1+inflationRate),
      max_income: bracket.max_income ? bracket.max_income * (1+inflationRate) : bracket.max_income,
    }))

    let applicableBracket = adjustedBrackets.find(bracket =>
      prevYearIncome >= bracket.min_income &&
      (bracket.max_income === undefined || prevYearIncome <= bracket.max_income)
    );
    
    const capitalGainsRate = applicableBracket ? applicableBracket.rate / 100 : 0;
    capitalGainsTax = prevYearGains * capitalGainsRate;
  }

  // c early withdrawal tax
  let earlyWithdrawalTax = 0;
  if (scenario.cache.prevYearEarlyWithdrawals && scenario.cache.prevYearEarlyWithdrawals > 0) {
    // 10% penalty on early withdrawals
    earlyWithdrawalTax = scenario.cache.prevYearEarlyWithdrawals * 0.1;
  }

  // TODO: state tax
  const stateIncomeTaxRate = 0.05;
  const stateIncomeTax = taxableIncome * stateIncomeTaxRate;
  const totalTax = federalIncomeTax + capitalGainsTax + earlyWithdrawalTax + stateIncomeTax;

  let discretionaryExpenses = 0;

  for (const eventseries of scenario.eventSeries) {
    if (eventseries.type !== "ExpenseEventSeries" || !eventseries.specifications.isDiscretionary || !eventSeriesInRange(scenario, eventseries)) {
      continue;
    }

    let currentAmount = scenario.cache.eventSeries[eventseries._id].currentAmount;

    if (eventseries.specifications.inflationAdjusted) {
      currentAmount *= 1 + scenario.cache.inflationRate;
    }

    if (scenario.maritalStatus === "married") {
      if (scenario.cache.year > scenario.cache.deathYear) {
        currentAmount *= 1 - eventseries.specifications.userPercent || 0.5;
      }
      if (scenario.cache.year > scenario.cache.spouseDeathYear) {
        currentAmount *= eventseries.specifications.userPercent || 0.5;
      }
    }

    // update the current amount
    scenario.cache.eventSeries[eventseries._id].currentAmount = currentAmount;
    discretionaryExpenses += currentAmount;
    const totalPaymentAmount = discretionaryExpenses + totalTax;

    // update output object
    output.totalExpenses += Number(totalPaymentAmount);
    output.totalDiscretionaryExpenses += Number(discretionaryExpenses);

    const cashInvestment = getCashInvestment(scenario);
    let cashValue = scenario.cache.investments[cashInvestment._id].value;

    let withdrawalNeeded = Math.max(0, totalPaymentAmount - cashValue);
    let financialGoal = scenario.financialGoal;
    let totalInvestments = getTotalAssets(scenario);

    // Pay what we can from cash
    scenario.cache.investments[cashInvestment._id].value = Math.max(0, cashValue - totalPaymentAmount);

    // If we need more funds, sell investments
    if (withdrawalNeeded > 0) {
      // Check if we have a spendingStrategy
      const spendingStrategy = scenario.spendingStrategy || scenario.investments.map((inv) => inv._id).filter((id) => id !== cashInvestment._id);
      let remainingWithdrawal = withdrawalNeeded;

      for (const invId of spendingStrategy) {
        if (remainingWithdrawal <= 0) break;

        // finds investment object
        const inv = scenario.investments.find((i) => i._id.toString() === (invId.toString()));
        if (!inv || inv._id.equals(cashInvestment._id)) continue;

        const invCache = scenario.cache.investments[inv._id];
        if (!invCache || invCache.value <= 0) continue;

        // if paying discretionary expense in full puts total asset below financial goal
        if (totalInvestments - currentAmount < financialGoal) {
          let maxPayable = Math.max(0, totalInvestments - financialGoal);
          invCache.value -= maxPayable;
          remainingWithdrawal -= maxPayable;
          break;
        }

        const withdrawAmount = Math.min(invCache.value, remainingWithdrawal);

        if (!invCache.purchasePrice) {
          invCache.purchasePrice = invCache.previousValue;
        }

        const fraction = withdrawAmount / invCache.value;

        if (inv.taxStatus === "Non Retirement") {
          const gain = withdrawAmount - fraction * invCache.purchasePrice;
          scenario.cache.currYearGains += gain;
          invCache.purchasePrice = (1 - fraction) * invCache.purchasePrice;
        }

        // if this is a pretax retirement account, it counts as income
        if (inv.taxStatus === "Pre Tax Retirement") {
          scenario.cache.currYearIncome += withdrawAmount;
        }

        // early withdrawal penalties
        const currentAge = year - scenario.birthYear;
        if ((inv.taxStatus === "Pre Tax Retirement" || inv.taxStatus === "After Tax Retirement") && currentAge < 59.5) {
          scenario.cache.currYearEarlyWithdrawals = (scenario.cache.currYearEarlyWithdrawals || 0) + withdrawAmount;
        }

        invCache.value -= withdrawAmount;
        remainingWithdrawal -= withdrawAmount;
      }

      // If we couldn't cover all expenses, log a warning
      if (remainingWithdrawal > 0) {
        console.warn(
          `[Nondiscretionary] Unable to cover all expenses: $${remainingWithdrawal} remains unpaid`
        );
      }
    }
  }
}

function step8_investEvent(scenario, output) {
  let investEvent = scenario.eventSeries.find(
    (es) => es.type === "InvestEventSeries" && eventSeriesInRange(scenario, es)
  );

  if (!investEvent) {
    console.log("No invest event series found in range.");
    return;
  }

  const cashInvestment = getCashInvestment(scenario);
  const currentCash = scenario.cache.investments[cashInvestment._id].value;
  const maximumCash = investEvent.specifications.maximumCash;
  const investCash = Math.min(currentCash, maximumCash);
  scenario.cache.investments[cashInvestment._id].value -= investCash;

  const strategy = investEvent.specifications.strategy;
  let percentages;
  if (investEvent.specifications.isGlidePath) {
    const startYear = scenario.cache.eventSeries[investEvent._id].start;
    const duration = scenario.cache.eventSeries[investEvent._id].duration;
    const currentYear = scenario.cache.year;
    const progressFraction = Math.min(
      1,
      Math.max(0, (currentYear - startYear) / duration)
    );
    percentages = investEvent.specifications.glidePathStart.map((start, i) => {
      const end = investEvent.specifications.glidePathEnd[i];
      return start + progressFraction * (end - start);
    });
    console.log("Glide path progress:", progressFraction);
    console.log("Current target percentages:", percentages);
  } else {
    percentages = investEvent.specifications.fixedPercentages;
  }

  let allocations = strategy.map((invId, i) => {
    return (percentages[i] / 100) * investCash;
  });
  console.log("percentages: ", percentages);
  console.log("allocations: ", allocations);
  let L = scenario.cache.afterTaxContributionLimit;
  let B = 0;

  for (let i = 0; i < strategy.length; i++) {
    const inv = scenario.investments.find(
      (x) => x.id.toString() === strategy[i].toString()
    );
    if (!inv || inv.taxStatus !== "After Tax Retirement") {
      continue;
    }
    B += allocations[i];
  }
  console.log("B: ", B);
  if (B > L) {
    console.log("After tax limit exceeded, scaling down: ", B, L);
    const scaleDown = L / B;
    let extraCash = 0;
    for (let i = 0; i < strategy.length; i++) {
      const inv = scenario.investments.find(
        (x) => x.id.toString() === strategy[i].toString()
      );
      if (inv && inv.taxStatus === "After Tax Retirement") {
        const original = allocations[i];
        const scaled = original * scaleDown;
        allocations[i] = scaled;
        extraCash += original - scaled;
      }
    }
    let totalNonAfterTaxWeight = 0;
    for (let i = 0; i < strategy.length; i++) {
      const inv = scenario.investments.find(
        (x) => x.id.toString() === strategy[i].toString()
      );
      if (inv && inv.taxStatus !== "After Tax Retirement") {
        totalNonAfterTaxWeight += percentages[i];
      }
    }
    if (totalNonAfterTaxWeight > 0) {
      for (let i = 0; i < strategy.length; i++) {
        const inv = scenario.investments.find(
          (x) => x.id.toString() === strategy[i].toString()
        );
        if (inv && inv.taxStatus !== "After Tax Retirement") {
          const weight = percentages[i] / totalNonAfterTaxWeight;
          allocations[i] += extraCash * weight;
        }
      }
    }
  }
  console.log("allocations: ", allocations);
  for (let i = 0; i < strategy.length; i++) {
    const investment = scenario.investments.find(
      (inv) => inv.id === strategy[i]
    );
    if (investment && scenario.cache.investments[investment._id]) {
      scenario.cache.investments[investment._id].value += allocations[i];
      console.log(
        `Invested $${allocations[i].toFixed(2)} into investment ${
          strategy[i]
        } (_id: ${investment._id})`
      );
    } else {
      console.warn(`No investment or cache entry found for: ${strategy[i]}`);
    }
  }
}

function step9_rebalance(scenario, output) {
  for (const eventseries of scenario.eventSeries) {
    if (eventseries.type !== "RebalanceEventSeries") continue;
    if (!eventSeriesInRange(scenario, eventseries)) continue;
    const spec = eventseries.specifications;
    const isGlidePath = spec.isGlidePath;
    const strategy = spec.strategy || [];
    let allocations = [];
    if (!isGlidePath) {
      allocations = spec.fixedPercentages;
    } else {
      const startYear = scenario.cache.eventSeries[eventseries._id].start;
      const duration = scenario.cache.eventSeries[eventseries._id].duration;
      const t = (scenario.cache.year - startYear) / duration;
      allocations = spec.glidePathStart.map((startPct, i) => {
        const endPct = spec.glidePathEnd[i] || 0;
        return startPct + (endPct - startPct) * t;
      });
    }
    console.log("Rebalance allocations:", allocations);
    let totalValue = 0;
    let currentValues = [];
    let investments = [];
    for (let i = 0; i < strategy.length; i++) {
      const inv = scenario.investments.find(x => x.id === strategy[i]);
      if (!inv) {
        console.warn('[Rebalance] Investment not found:', strategy[i]);
        currentValues[i] = 0;
        investments[i] = null;
        continue;
      }
      investments[i] = inv;
      const invCache = scenario.cache.investments[inv._id];
      if (!invCache) {
        console.warn('[Rebalance] Investment cache not found:', inv._id);
        currentValues[i] = 0;
        continue;
      }
      currentValues[i] = invCache.value;
      totalValue += currentValues[i];
      console.log(`Investment ${inv._id} current value: $${currentValues[i].toFixed(2)}`);
    }
    if (totalValue <= 0) {
      console.warn('[Rebalance] Total value is zero or negative, skipping rebalance.');
      continue;
    }

    let targetValues = allocations.map((pct) => totalValue * (pct / 100));
    // process the sales
    for (let i = 0; i < strategy.length; i++) {
      const inv = investments[i];
      if (!inv) continue;
      const invCache = scenario.cache.investments[inv._id];
      if (!invCache) continue;
      if (currentValues[i] > targetValues[i]) {
        const sellAmount = currentValues[i] - targetValues[i];
        if (inv.taxStatus === "Non Retirement") {
          if (!invCache.purchasePrice) {
            invCache.purchasePrice = invCache.previousValue;
          }
          const fraction = sellAmount / invCache.value;
          const costBasis = fraction * invCache.purchasePrice;
          const gain = Math.max(0, sellAmount - costBasis); // to make sure gain isn't negative
          scenario.cache.currYearGains = (scenario.cache.currYearGains || 0) + gain;
          invCache.purchasePrice = (1 - fraction) * invCache.purchasePrice;
        }
        invCache.value -= sellAmount;
        console.log(`Sold $${sellAmount.toFixed(2)} of investment ${inv._id}`);
      }
    }
    // process the purchases
    for (let i = 0; i < strategy.length; i++) {
      const inv = investments[i];
      if (!inv) continue;
      const invCache = scenario.cache.investments[inv._id];
      if (!invCache) continue;
      if (currentValues[i] < targetValues[i]) {
        const buyAmount = targetValues[i] - currentValues[i];
        invCache.value += buyAmount;
        console.log(`Purchased $${buyAmount.toFixed(2)} of investment ${inv._id}`);
      }
    }
  }
}

function step10_updatePrevious(scenario, output) {
  scenario.cache.prevYearIncome = scenario.cache.currYearIncome;
  scenario.cache.prevYearSS = scenario.cache.currYearSS;
  scenario.cache.prevYearGains = scenario.cache.currYearGains;
  scenario.cache.currYearIncome = 0;
  scenario.cache.currYearSS = 0;
  scenario.cache.currYearGains = 0;
  for (investment of scenario.investments) {
    scenario.cache.investments[investment._id].previousValue =
      scenario.cache.investments[investment._id].value;
  }
  scenario.cache.prevYearEarlyWithdrawals =
    scenario.cache.currYearEarlyWithdrawals;
  scenario.cache.currYearEarlyWithdrawals = 0;
}

async function simulateYear(scenario) {
  console.log("called simulate year");
  await step1_preliminaries(scenario);

  output = {
    year: scenario.cache.year,
    financialGoal: scenario.financialGoal,
    totalInvestments: 0,
    totalIncome: 0,
    totalExpenses: 0,
    totalDiscretionaryExpenses: 0,
    earlyWithdrawalTax: 0,
    investments: {},
    incomeByEventSeries: {},
    expensesByEventSeries: {},
    taxes: {
      federalIncomeTax: 0,
      stateIncomeTax: 0,
      capitalGainsTax: 0,
      earlyWithdrawalTax: 0,
      totalTax: 0,
    },
  };

  step1_preliminaries(scenario, output);
  
  console.log("step 2");
  step2_income(scenario, output);
  console.log(scenario.cache);

  // function must await because of rmd data from DB
  console.log("step 3");
  await step3_rmd(scenario, output);
  console.log(scenario.cache);

  console.log("step 4");
  step4_updateInvestments(scenario, output);
  console.log(scenario.cache);

  // function must await because of tax data from DB
  console.log("step 5");
  await step5_roth_optimizer(scenario, output);

  console.log("step 6");;
  await step6_nondiscretionary(scenario, output);

  console.log("step 7");
  await step7_discretionary(scenario, output);

  console.log("step 8");
  step8_investEvent(scenario, output);

  console.log("step 9");
  step9_rebalance(scenario, output);

  output.totalIncome = scenario.cache.currYearIncome || 0;
  output.totalInvestments = getTotalAssets(scenario) || 0;
  output.earlyWithdrawalTax = scenario.cache.currYearEarlyWithdrawals;

  for (const investmentId in scenario.cache.investments) {
    const investment = scenario.investments.find(
      (inv) => inv._id.toString() === investmentId
    );
    if (investment) {
      const investmentTypeId = investment.investmentType.toString();
      const investmentType = scenario.investmentTypes.find(
        (type) => type._id.toString() === investmentTypeId
      );
      output.investments[investmentId] = {
        value: scenario.cache.investments[investmentId].value,
        name: investmentType.name + " " + investment.taxStatus || "Investment",
      };
    }
  }

  for (const eventSeries of scenario.eventSeries) {
    if (
      eventSeries.type === "IncomeEventSeries" &&
      eventSeriesInRange(scenario, eventSeries)
    ) {
      const seriesCache = scenario.cache.eventSeries[eventSeries._id];
      if (seriesCache) {
        output.incomeByEventSeries[eventSeries._id] = {
          name: eventSeries.name || "Income Source",
          amount: seriesCache.currentAmount || 0,
        };
      }
    }
  }

  for (const eventSeries of scenario.eventSeries) {
    if (
      eventSeries.type === "ExpenseEventSeries" &&
      eventSeriesInRange(scenario, eventSeries)
    ) {
      const seriesCache = scenario.cache.eventSeries[eventSeries._id];
      if (seriesCache) {
        output.expensesByEventSeries[eventSeries._id] = {
          name: eventSeries.name || "Expense",
          amount: seriesCache.currentAmount || 0,
        };
      }
    }
  }

  console.log("step 10");
  step10_updatePrevious(scenario, output);
  console.log(scenario.cache);

  return output;
}

function applyParameters(scenario, param) {
  if (!param || Object.keys(param).length === 0) {
    console.log("No parameters provided, using default values.");
    return;
  }

  console.log("Applying parameters:", param);

  // Roth conversion option is a special case - just a boolean toggle
  if (param.rothConversionOpt !== undefined) {
    scenario.rothConversionOpt = param.rothConversionOpt;
    console.log(`Set Roth Conversion Option to: ${param.rothConversionOpt}`);
    return;
  }

  for (const paramKey in param) {
    const parameter = param[paramKey];
    if (paramKey.startsWith("eventSeries")) {
      const seriesId = parameter.seriesID;
      if (!seriesId) {
        console.warn("No series ID provided for parameter", paramKey);
        continue;
      }
      const eventSeriesCache = scenario.cache.eventSeries[seriesId];
      if (!eventSeriesCache) {
        console.warn(`Event series ${seriesId} not found in cache`);
        continue;
      }
      if (parameter.startYear) {
        eventSeriesCache.start = parameter.value;
        console.log(
          `Set start year of event series ${seriesId} to ${parameter.value}`
        );
      } else {
        eventSeriesCache.duration = parameter.value;
        console.log(
          `Set duration of event series ${seriesId} to ${parameter.value}`
        );
      }
      for (const esId in scenario.cache.eventSeries) {
        const eventSeries = scenario.eventSeries.find(
          (es) => es._id.toString() === esId
        );
        if (!eventSeries) continue;
        if (
          eventSeries.start &&
          eventSeries.start.type === "EventStart" &&
          eventSeries.start.event.toString() === seriesId
        ) {
          scenario.cache.eventSeries[esId].start = eventSeriesCache.start;
          console.log(
            `Updated dependent event series ${esId} start to ${eventSeriesCache.start}`
          );
        }
        if (
          eventSeries.start &&
          eventSeries.start.type === "EventEnd" &&
          eventSeries.start.event.toString() === seriesId
        ) {
          scenario.cache.eventSeries[esId].start =
            eventSeriesCache.start + eventSeriesCache.duration;
          console.log(
            `Updated dependent event series ${esId} start to ${
              eventSeriesCache.start + eventSeriesCache.duration
            }`
          );
        }
      }
    }
    else if (paramKey.startsWith("initialAmount")) {
      const seriesId = parameter.seriesID;
      if (!seriesId) {
        console.warn("No series ID provided for parameter", paramKey);
        continue;
      }
      const eventSeriesCache = scenario.cache.eventSeries[seriesId];
      if (!eventSeriesCache) {
        console.warn(`Event series ${seriesId} not found in cache`);
        continue;
      }
      const eventSeries = scenario.eventSeries.find(
        (es) => es._id.toString() === seriesId
      );
      if (
        !eventSeries ||
        (eventSeries.type !== "IncomeEventSeries" &&
          eventSeries.type !== "ExpenseEventSeries")
      ) {
        console.warn(
          `Event series ${seriesId} is not an income or expense series`
        );
        continue;
      }
      eventSeriesCache.currentAmount = parameter.value;
      eventSeries.specifications.initialAmount = parameter.value;
      console.log(`Set initial amount of ${seriesId} to ${parameter.value}`);
    }
    else if (paramKey.startsWith("investPercentage")) {
      const seriesId = parameter.seriesID;
      if (!seriesId) {
        console.warn("No series ID provided for parameter", paramKey);
        continue;
      }
      const eventSeries = scenario.eventSeries.find(
        (es) =>
          es._id.toString() === seriesId && es.type === "InvestEventSeries"
      );
      if (!eventSeries) {
        console.warn(`Invest event series ${seriesId} not found`);
        continue;
      }
      const firstPct = parameter.value;
      const secondPct = 100 - firstPct;
      if (
        eventSeries.specifications.fixedPercentages &&
        eventSeries.specifications.fixedPercentages.length >= 2
      ) {
        eventSeries.specifications.fixedPercentages[0] = firstPct;
        eventSeries.specifications.fixedPercentages[1] = secondPct;
        console.log(
          `Set investment percentages of ${seriesId} to ${firstPct}% and ${secondPct}%`
        );
      } else {
        console.warn(
          `Invest event series ${seriesId} does not have at least 2 fixed percentages`
        );
      }
    }
  }
}

async function runSimulation(scenarioId, param = {}, seed = null) {
  if (seed && Math.seedrandom) {
    Math.seedrandom(seed);
  }
  let outputs = [];
  scenario = await initiateSimulation(scenarioId);
  applyParameters(scenario, param);
  let year = 0;
  while (scenario.cache.year < scenario.cache.deathYear) {
    year += 1;
    output = await simulateYear(scenario);
    outputs.push(output);
    scenario.cache.year++;
  }
  return { scenario, outputs };
}

module.exports = { runSimulation };

