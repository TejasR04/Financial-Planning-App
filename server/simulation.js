const Scenario = require("./models/Scenario");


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
            previousValue: investment.value,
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

async function simulateYear(scenario) {
    step1_preliminaries(scenario);  

    output = {
        year: scenario.cache.year,
        currYearSS: 0,
        currYearIncome: 0, 
    }

    step2_income(scenario, output);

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