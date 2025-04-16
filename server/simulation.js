const Scenario = require("./models/Scenario");
const mongoose = require('mongoose');

// Define a simple model for the federal_taxes collection
const FederalTaxSchema = new mongoose.Schema({}, { strict: false });
const FederalTax = mongoose.model('federal_taxes', FederalTaxSchema);

// SOURCE: https://stackoverflow.com/questions/25582882/javascript-math-random-normal-distribution-gaussian-bell-curve
// using Box-Muller transform
function getNormalDistributionValue(mean, stdDev) {
    const u = 1 - Math.random();
    const v = Math.random();
    const z = Math.sqrt( -2.0 * Math.log( u ) ) * Math.cos( 2.0 * Math.PI * v );
    return z * stdDev + mean;

}

function getUniformDistributionValue(lower, upper) {
    return Math.random() * (upper+1 - lower) + lower;
}

function getDistributionValue(distribution) {
    if (distribution.type === 'Fixed')
        return distribution.value;
    else if (distribution.type === 'Normal')
        return getNormalDistributionValue(distribution.mean, distribution.stdev);
    else if (distribution.type === 'Uniform')
        return getUniformDistributionValue(distribution.lower, distribution.upper);
    else
        throw new Error(`Unknown distribution type: ${distribution.type}`);
}

// TODO: tax data
// TODO: set current year
// TODO: load eventseries specifications
// TODO: allow for changes to values according to the explorers
async function initiateSimulation(scenarioId) {
    const scenario = await Scenario.findById(scenarioId)
    .populate({
        path: 'eventSeries',
        populate: {
            path: 'specifications'
        }
    })
    .populate('investments')
    .populate('investmentTypes');

    scenario.cache = {
        eventSeries: {},
        investments: {},
        investmentTypes: {}
    };
    for (eventseries of scenario.eventSeries) {
        scenario.cache.eventSeries[eventseries._id] = {
            start: getDistributionValue(eventseries.start), 
            duration: getDistributionValue(eventseries.duration)
        };

        if (eventseries.type === 'IncomeEventSeries' || eventseries.type === 'ExpenseEventSeries') {
            scenario.cache.eventSeries[eventseries._id].currentAmount = eventseries.specifications.initialAmount;
        }
        // figure out initialization of invest/rebalance event series
    }
    for (investment of scenario.investments) {
        scenario.cache.investments[investment._id] = {
            value: investment.value,
            previousValue: investment.value
        };
    }
    for (investmentType of scenario.investmentTypes) {
        scenario.cache.investmentTypes[investmentType._id] = {};
    }

    scenario.cache.startYear = new Date().getFullYear();
    scenario.cache.year = scenario.cache.startYear;

    scenario.cache.lifeExpectancy = getDistributionValue(scenario.lifeExpectancy);
    scenario.cache.deathYear = scenario.birthYear + scenario.cache.lifeExpectancy; 
    if (scenario.maritalStatus === 'married') {
        scenario.cache.spouseLifeExpectancy = getDistributionValue(scenario.spouseLifeExpectancy);
        scenario.cache.spouseDeathYear = scenario.spouseBirthYear + scenario.cache.spouseLifeExpectancy; 
    }

    scenario.cache.afterTaxContributionLimit = scenario.afterTaxContributionLimit;

    return scenario;
}

function eventSeriesInRange(scenario, eventseries) {
    const start = scenario.cache.eventSeries[eventseries._id].start;
    const duration = scenario.cache.eventSeries[eventseries._id].duration;
    const year = scenario.cache.year;
    return year >= start && year < start + duration;
}

function step1_preliminaries(scenario) {
    // TODO: inflation adjusted tax brackets
    scenario.cache.inflationRate = getDistributionValue(scenario.inflationAssumption);
    // initiate values that are sampled yearly
    for (eventseries of scenario.eventSeries) {
        if (eventseries.type === 'IncomeEventSeries' || eventseries.type === 'ExpenseEventSeries') {
            scenario.cache.eventSeries[eventseries._id].expectedChange = getDistributionValue(eventseries.specifications.expectedChange);
        }
    }
    for (investmentType of scenario.investmentTypes) {
        scenario.cache.investmentTypes[investmentType._id].expectedAnnualIncome = getDistributionValue(investmentType.expectedAnnualIncome);
        scenario.cache.investmentTypes[investmentType._id].expectedAnnualReturn = getDistributionValue(investmentType.expectedAnnualReturn);
    }

    scenario.cache.afterTaxContributionLimit = scenario.cache.afterTaxContributionLimit * (1 + scenario.cache.inflationRate/100);
}

function getCashInvestment(scenario) {
    const cashType = scenario.investmentTypes.find(type => 
        type.name === 'cash'
    );
    
    const cashInvestment = scenario.investments.find(inv => 
        inv.investmentType.toString() === cashType._id.toString()
    );

    return cashInvestment;
}

function step2_income(scenario, output) {
    for (eventseries of scenario.eventSeries) {
        if (eventseries.type !== 'IncomeEventSeries') {
            continue;
        }
        // a update the amount with the annual change
        if (eventSeriesInRange(scenario, eventseries)) {
            if (scenario.cache.year !== scenario.cache.startYear) {
                if (scenario.cache.eventSeries[eventseries._id].expectedChange.type === 'fixed') {
                    scenario.cache.eventSeries[eventseries._id].currentAmount += scenario.cache.eventSeries[eventseries._id].expectedChange.value;
                }
                else {
                    scenario.cache.eventSeries[eventseries._id].currentAmount *= scenario.cache.eventSeries[eventseries._id].expectedChange.value / 100;
                }
            } 
        }
        // b adjust for inflation
        if (eventseries.specifications.inflationAdjusted) {
            scenario.cache.eventSeries[eventseries._id].currentAmount *= (1 + scenario.cache.inflationRate);
        }

        currentAmount = scenario.cache.eventSeries[eventseries._id].currentAmount;
        // c remove portion if user or spouse is dead
        if (scenario.maritalStatus === 'married') {
            if (scenario.cache.year > scenario.cache.deathYear) {
                currentAmount *= (1 - eventseries.specifications.userPercent);
            }
            if (scenario.cache.year > scenario.cache.spouseDeathYear) {
                currentAmount *= eventseries.specifications.userPercent;
            }
        }

        // d add to to cash investment
        let cashid = getCashInvestment(scenario)._id;
        scenario.cache.investments[cashid].value += currentAmount;

        // e update current year income
        output.currYearIncome += currentAmount;
        
        // update current year ss if applicable
        if (eventseries.specifications.isSocialSecurity) {
            scenario.cache.currYearSS += currentAmount;
        }
    }
}


async function step5_roth_optimizer(scenario) {
  if (!scenario.rothConversionOpt) return;
  console.log("[RothOptimizer] --- step3_roth_optimizer START ---");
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
  console.log("[RothOptimizer] year:", year);
  const fedTaxDoc = await FederalTax.findOne({ year:year-1 });
  console.log("[RothOptimizer] Fetched federal tax doc:", fedTaxDoc);
  if (!fedTaxDoc || !fedTaxDoc.income_tax_rates) {
    console.log(
      "[RothOptimizer] No federal tax doc or income_tax_rate found for year",
      year
    );
    return;
  }
  const brackets =
    fedTaxDoc.income_tax_rate.single || fedTaxDoc.income_tax_rate;
  console.log((ket = null));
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
  if (scenario.rothMaxConversion) {
    rc = Math.min(rc, scenario.rothMaxConversion);
  }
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
  console.log("[RothOptimizer] --- step3_roth_optimizer END ---");
}

function step9_rebalance(scenario, output) {
    for (const eventseries of scenario.eventSeries) {
        if (eventseries.type !== 'RebalanceEventSeries') continue;
        if (!eventSeriesInRange(scenario, eventseries)) continue;
        const spec = eventseries.specifications;
        const isGlidePath = spec.isGlidePath;
        const strategy = spec.strategy; // array of investment _ids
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
        let totalValue = 0;
        let currentValues = [];
        for (let i = 0; i < strategy.length; i++) {
          const invId = strategy[i];
          if (!scenario.cache.investments[invId]) {
            console.warn(
              `[Rebalance] Investment ${invId} not found in cache for strategy.`
            );
            currentValues[i] = 0;
            continue;
          }
          const invCache = scenario.cache.investments[invId];
          currentValues[i] = invCache.value;
          totalValue += invCache.value;
        }
        if (totalValue <= 0) {
            continue;
        }

        let targetValues = allocations.map(pct => totalValue * (pct / 100));
        // process the sales
        for (let i = 0; i < strategy.length; i++) {
            const invId = strategy[i];
            const inv = scenario.investments.find(x => x._id.equals(invId));
            if (!inv || !scenario.cache.investments[invId]) {
                continue;
            }
            const invCache = scenario.cache.investments[invId];
            if (currentValues[i] > targetValues[i]) {
                const sellAmount = currentValues[i] - targetValues[i];
                invCache.value -= sellAmount;
                if (inv.taxStatus === 'Non Tax Retirement') {
                    output.curYearGains = (output.curYearGains || 0) + sellAmount;
                }
            }
        }
        // process the purchases
        for (let i = 0; i < strategy.length; i++) {
            const invId = strategy[i];
            if (!scenario.cache.investments[invId]) {
                 continue; 
            }
            const invCache = scenario.cache.investments[invId];
            if (currentValues[i] < targetValues[i]) {
                const buyAmount = targetValues[i] - currentValues[i];
                invCache.value += buyAmount;
            }
        }
    }
}

// TODO: figure out tax
function step4_updateInvestments(scenario, output) {
    for (investment of scenario.investments) {
        let investmentType = scenario.investmentTypes[investment.investmentType];
        let investmentTypeCache = scenario.cache.investmentTypes[investment.investmentType];
        let investmentCache = scenario.cache.investments[investment._id];
        let generatedIncome;
        // a calculate generated income
        if (investmentType.expectedAnnualIncome.type === 'fixed') {
            generatedIncome = investmentTypeCache.expectedAnnualIncome.value;
        } else {
            generatedIncome = investmentTypeCache.expectedAnnualIncome.value * investmentCache.value / 100;
        }

        // b update current year income
        output.currYearIncome += generatedIncome;
        scenario.cache.currYearIncome = output.currYearIncome;

        // d calculate return
        if (investmentType.expectedAnnualReturn.type === 'fixed') {
            investmentCache.value += investmentTypeCache.expectedAnnualReturn.value;
        } else {
            investmentCache.value *= investmentTypeCache.expectedAnnualReturn.value / 100;
        }

        // c add income to value
        investmentCache.value += generatedIncome;

        // e calculate expenses
        let expense = investmentType.expenseRatio/100 * (investmentCache.value - investmentCache.previousValue)/2;
        investmentCache.value -= expense;
    }
}

function step8_investEvent(scenario) {
    let eventseries = scenario.eventSeries.find(es => 
        es.type === 'InvestEventSeries' && eventSeriesInRange(scenario, es)
    );

    if (!eventseries) {
        return;
    }

    let excessCash = eventseries.maximumCash - getCashInvestment(scenario).value;
    if (excessCash < 0) {
        return;
    }

    let percentages;
    if (eventseries.specifications.isGlidePath) {
        percentages = eventseries.specifications.glidePathStart.map((start, i) => {
            return (eventseries.specifications.glidePathEnd[i] - start) / eventseries.specifications.duration;
        });
    } else {
        percentages = eventseries.specifications.fixedPercentages;
    }

    let L = scenario.cache.afterTaxContributionLimit;
    let B = 0;
    for (let i = 0; i < strategy.length; i++) {
        if (scenario.investments[strategy[i]].taxStatus !== 'After Tax Retirement') {
            continue;
        }
        B += percentages[i]/100 * excessCash;
    }
    if (B > L) {
        let extraNonAfterTaxCash = B - L;
        // scale down the purchases of after tax retirement investments
        let nonAfterTaxPercent = 0;
        for (let i = 0; i < strategy.length; i++) {
            // add up the non after tax percent to distribute the extra cash
            if (scenario.investments[strategy[i]].taxStatus !== 'After Tax Retirement') {
                nonAfterTaxPercent += percentages[i];
                continue;
            }
            scenario.cache.investments[strategy[i]].value += percentages[i]/100 * excessCash * L/B;
        }
        // scale up other purchases
        for (let i = 0; i < strategy.length; i++) {
            if (scenario.investments[strategy[i]].taxStatus === 'After Tax Retirement') {
                continue;
            }
            scenario.cache.investments[strategy[i]].value += 
                (percentages[i]/100 * excessCash) + (percentages[i]/nonAfterTaxPercent * extraNonAfterTaxCash);
        }
    } else {
        for (let i = 0; i < strategy.length; i++) {
            scenario.cache.investments[strategy[i]].value += percentages[i]/100 * excessCash;
        }
    }
}

function step3_rmd(scenario) {
    let currentYear = scenario.cache.year;


    //checking that this step should be run
    // returns a new array that contains the pre-tax investments from the previous year
    const previousYearPreTax = scenario.investments.filter(investment => {
        return (investment.taxStatus === "pre-tax");
    });

    hasPositiveInvestment = previousYearPreTax.some(i => i > 0);
    if (!(currentYear - scenario.birthYear >= 74) && (hasPositiveInvestment)) {
        return;
    }
        
    // b and c
    // TO DO: scrape divisor from RMD table based on the user's age
    let d = 26.5;
    let s = 0;

    for (investment of PreviousYearPreTax) {
        s += scenario.cache.investments[investment._id].value;
    }

    // d
    rmd = s/d;
    // e
    scenario.cache.currYearIncome += rmd;
    
    // TODO: populate rmd strategy in initiate simulation
    for (source of scenario.RMDStrategy) {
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
                inv.taxStatus === "non-retirement"
        );

        if (!target) {
            target = {
                _id: `generated-${Date.now()}-${Math.random()}`, // fake ID for new object
                investmentType: source.investmentType,
                taxStatus: "non-retirement",
                value: 0
            };
            scenario.investments.push(target);
            scenario.cache.investments[target._id] = {
                value: 0,
                previousValue: 0
            };
        }
        
        scenario.cache.investments[target._id].currentValue += transferAmount;
        
        if (rmd <= 0) {
            break;
        }

    }
}

async function simulateYear(scenario) {
    step1_preliminaries(scenario);  

    output = {
        year: scenario.cache.year,
        currYearSS: 0,
        currYearIncome: 0, 
        currYearGains: 0,
    }

    step2_income(scenario, output);

    step3_rmd(scenario);

    // function must be await because of tax data from DB
    await step5_roth_optimizer(scenario);
    step9_rebalance(scenario, output);

    return output;
}

async function runSimulation(scenarioId) {
    let outputs = [];
    scenario = await initiateSimulation(scenarioId);
    while (scenario.cache.year < scenario.cache.deathYear) {
        output = await simulateYear(scenario);
        outputs.push(output);
        scenario.cache.year++;
    }
    return scenario, output;
}