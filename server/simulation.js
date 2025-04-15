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
async function initiateSimulation() {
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
                    scenario.cache.eventSeries[eventseries._id].currentAmount *= scenario.cache.eventSeries[eventseries._id].expectedChange.value;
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
        // TODO: figure out what this means??????

        output.currYearIncome += currentAmount;

        if (eventseries.specifications.isSocialSecurity) {
            output.currYearSS += currentAmount;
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
    }

    step2_income(scenario, output);
    step3_rmd(scenario);
}