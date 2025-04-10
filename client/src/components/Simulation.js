import axios from 'axios';


export default function Simulation() {

    // 2. Run income events, adding the income to the cash investment

    incomeEventsArray = getIncomeEvents();
    for (incomeEvent in incomeEventsArray) {
        cashInvestment += incomeEvent.initialAmount;
    }

    const getIncomeEvents = async() => {
        try {
            response = await axios.get("http://localhost:8000/test/EventSeries");
            const incomeEvents = response.data.filter(event => event.type === "IncomeEventSeries");
            return incomeEvents
        } catch (error) {
            console.error("Error fetching income events", error);
        }
    }

    return(
        <>
        </>
    );
}

