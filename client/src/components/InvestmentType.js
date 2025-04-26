import { ObjectId } from 'bson';
import "../stylesheets/Scenario.css";

import DistributionSelector, {
  validateDistributionState,
  distributionStateToObject,
  resetDistributionState,
} from "./DistributionSelector";
import MetricSelector from "./MetricSelector";

export default function CreateInvestmentType({props}) {
  const incomeDistribution = props.itIncomeDistribution;
  const returnDistribution = props.itReturnDistribution;

  const setIncomeFixed = () => {
    props.setNewInvestmentType({
      ...props.newInvestmentType,
      expectedAnnualIncome: {
        ...props.newInvestmentType.expectedAnnualIncome,
        isFixed: !props.newInvestmentType.expectedAnnualIncome.isFixed,
      }
    });
  }

  const setReturnFixed = () => {
    props.setNewInvestmentType({
      ...props.newInvestmentType,
      expectedAnnualReturn: {
        ...props.newInvestmentType.expectedAnnualReturn,
        isFixed: !props.newInvestmentType.expectedAnnualReturn.isFixed,
      }
    });
  }

  const handleInvestmentType = () => {
    let data = props.newInvestmentType;
    data._id = new ObjectId().toString();
  
    data.expectedAnnualIncome.value = distributionStateToObject(
      incomeDistribution,
      "Please input valid income values"
    );
    data.expectedAnnualReturn.value = distributionStateToObject(
      returnDistribution,
      "Please input valid return values"
    );
    data.taxability = data.taxability === "Tax Exempt" ? true : false;
    data.expectedAnnualIncome.metric = data.expectedAnnualIncome.isFixed
      ? "fixed"
      : "percent";
    delete data.expectedAnnualIncome.isFixed;
    data.expectedAnnualReturn.metric = data.expectedAnnualReturn.isFixed
      ? "fixed"
      : "percent";
    delete data.expectedAnnualReturn.isFixed;
  
    // Error handling
    if (
      !data.name ||
      !data.description ||
      !data.expenseRatio
    ) {
      alert("Please fill in all required fields");
      return;
    }
    if (
      !validateDistributionState(incomeDistribution) ||
      !validateDistributionState(returnDistribution)
    ) {
      return;
    }
  
    // reset new investment type
    props.setNewInvestmentType({
      name: "",
      description: "",
      expenseRatio: "",
      taxability: "Taxable",
      expectedAnnualIncome: { isFixed: true, value: {} },
      expectedAnnualReturn: { isFixed: true, value: {} },
    });
    resetDistributionState(incomeDistribution);
    resetDistributionState(returnDistribution);
    // append data to investment types
    props.setInvestmentTypes([...props.investmentTypes, data]);
    console.log("Investment Type created successfully", data);
    console.log(props.investmentTypes);
  };
  
  
  return (
    <div >
      <div className="section-header"> Investment Type Management </div>

      <div className="form-group">
        <div className="form-label"> Name </div>
        <input 
          className="input-field" 
          placeholder="Name" 
          value={props.newInvestmentType.name} 
          onChange={(e)=>props.setNewInvestmentType({...props.newInvestmentType, name: e.target.value})} 
        />
      </div>

      <div className="form-group">
        <div className="form-label"> Description </div>
        <input
          className="input-field"
          placeholder="Description"
          value={props.newInvestmentType.description}
          onChange={(e)=>props.setNewInvestmentType({...props.newInvestmentType, description: e.target.value})}
        />
      </div>

      <div className="form-group">
        <div className="form-label"> Expense Ratio </div>
        <input
          className="input-field"
          placeholder="Expense Ratio"
          type="number"
          step="any"
          value={props.newInvestmentType.expenseRatio}
          onChange={(e)=>props.setNewInvestmentType({...props.newInvestmentType, expenseRatio: e.target.value})}
        />
      </div>

      <div className="form-group">
        <div className="form-label"> Expected Annual Income </div>
        <MetricSelector 
          fixed={props.newInvestmentType.expectedAnnualIncome.isFixed} 
          setFixed={setIncomeFixed}
        />
        <DistributionSelector state={incomeDistribution} />
      </div>

      <div className="form-group">
        <div className="form-label"> Expected Annual Return </div>
        <MetricSelector 
          fixed={props.newInvestmentType.expectedAnnualReturn.isFixed} 
          setFixed={setReturnFixed}
        />
        <DistributionSelector state={returnDistribution} />
      </div>
      
      <div className="form-group">
        <div className="form-label"> Taxability </div>
        <select 
        value={props.newInvestmentType.taxability} 
        onChange={(e)=>props.setNewInvestmentType({...props.newInvestmentType, taxability: e.target.value})}
        className="input-field"
        >
          <option> Tax Exempt </option>
          <option> Taxable </option>
        </select>
      </div>

      <button
        type="button"
        className="button secondary"
        onClick={handleInvestmentType}
      >
        {" "}
        Create Investment Type{" "}
      </button>
    </div>
  );
}
