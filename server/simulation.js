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

// TODO: set current year
// TODO: load eventseries specifications
// TODO: allow for changes to values according to the explorers
async function initiateSimulation() {
    const scenario = await Scenario.findById(scenarioId).populate('eventSeries').populate('investments').populate('investmentTypes');
    scenario.cache = {
        eventSeries: {},
        investments: {},
        investmentTypes: {}
    };
    for (eventseries of scenario.eventSeries) {
        scenario.cache.eventSeries[eventseries._id] = {start: getDistributionValue(eventseries.start), duration: getDistributionValue(eventseries.duration)};
    }
    for (investment of scenario.investments) {
        scenario.cache.investments[investment._id] = {};
    }
    for (investmentType of scenario.investmentTypes) {
        scenario.cache.investmentTypes[investmentType._id] = {};
    }


    // populate distribution values
    scenario.cache.lifeExpectancy = getDistributionValue(scenario.lifeExpectancy);
    if (scenario.maritalStatus === 'married') {
        scenario.cache.spouseLifeExpectancy = getDistributionValue(scenario.spouseLifeExpectancy);
    }
    scenario.cache.inflationAssumption = getDistributionValue(scenario.inflationAssumption);


    return scenario;
}

function eventSeriesInRange(scenario, eventseries, year) {
    const start = scenario.cache.eventSeries[eventseries._id].start;
    const duration = scenario.cache.eventSeries[eventseries._id].duration;
    const year = scenario.cache.year;
    return year >= start && year < start + duration;
}

async function simulateYear(scenario) {
    // initiate values that are sampled yearly
    for (eventseries of scenario.eventSeries) {
        if (eventseries.type === 'IncomeEventSeries' || eventseries.type === 'ExpenseEventSeries') {
            scenario.cache.eventSeries[eventseries._id].expectedChange = getDistributionValue(eventseries.specifications.expectedChange);
        }
    }

    output = {}

    for (eventseries of scenario.eventSeries) {
        if (eventseries.type !== 'IncomeEventSeries' || !eventSeriesInRange(scenario, eventseries)) {
            continue;
        }

    }
}