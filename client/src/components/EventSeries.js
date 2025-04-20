import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import "../stylesheets/Scenario.css";

import DistributionSelector, {
  createDistributionState,
} from "./DistributionSelector";

export default function CreateEventSeries({ props }) {
  const [expenseSpec, setExpenseSpec] = useState({});
  const [investSpec, setInvestSpec] = useState({});
  const [incomeSpec, setIncomeSpec] = useState({});
  const [rebalanceSpec, setRebalanceSpec] = useState({});

  const startYearDistribution = createDistributionState();
  const durationDistribution = createDistributionState();
  const handleAddEventSeries = () => {
    addEventSeries();
  };
  const handleRemoveEventSeries = async (id) => {
    try {
      // Remove it from the local state
      props.setEventSeries((prevSeries) =>
        prevSeries.filter((series) => series._id !== id && series.id !== id)
      );

      // Then, delete it from the database if it has an _id
      if (id && id.length > 10) {
        console.log("Deleting event series from database:", id);
        await axios.delete(`http://localhost:8000/test/EventSeries/${id}`);
        console.log("Event series deleted from database");
      }
    } catch (error) {
      console.error("Error deleting event series:", error);
      alert(
        "Error removing event series. The item was removed from this scenario but may still exist in the database."
      );
    }
  };

  const createSpec = async (type, specData) => {
    try {
      if (
        !type ||
        ![
          "IncomeEventSeries",
          "ExpenseEventSeries",
          "InvestEventSeries",
          "RebalanceEventSeries",
        ].includes(type)
      ) {
        console.error("Invalid event series type:", type);
        return null;
      }

      // Make sure specData is not empty
      if (!specData) {
        console.error("No specification data provided");
        return null;
      }

      console.log(`Creating ${type} with data:`, specData);
      const response = await axios.post(
        `http://localhost:8000/test/${type}`,
        specData
      );
      return response.data._id;
    } catch (error) {
      console.error("Failed to create specification:", error);
      return null;
    }
  };

  const addEventSeries = async () => {
    const {
      type,
      expenseDetails,
      investDetails,
      incomeDetails,
      rebalanceDetails,
    } = props.newEventSeries;

    // Validate required fields
    if (!props.newEventSeries.name) {
      alert("Please enter a name for the event series");
      return;
    }

    if (!type) {
      alert("Please select an event series type");
      return;
    }

    let specData;

    if (type === "ExpenseEventSeries") {
      specData = expenseDetails;
    } else if (type === "InvestEventSeries") {
      specData = investDetails;
    } else if (type === "IncomeEventSeries") {
      specData = incomeDetails;
    } else if (type === "RebalanceEventSeries") {
      specData = rebalanceDetails;
    }

    try {
      const specId = await createSpec(type, specData);

      if (!specId) {
        alert("Failed to create specification. Please try again.");
        return;
      }

      const eventSeriesData = {
        name: props.newEventSeries.name,
        description: props.newEventSeries.description || "",
        start: props.newEventSeries.start,
        duration: props.newEventSeries.duration,
        type: type,
        specifications: specId,
      };

      console.log("Sending event series data:", eventSeriesData);

      const response = await axios.post(
        "http://localhost:8000/test/EventSeries",
        eventSeriesData
      );
      const newSeries = response.data;
      props.setEventSeries((prev) => [...prev, newSeries]);
      console.log("Event Series created:", response.data);

      // Reset the form
      props.setNewEventSeries({
            name: '',
            description: '',
            start: {
                type: '',
                distribution: null,
                event: null
            },
            duration: null,
            type: '',
            specifications: null,
            // Income-specific fields
            incomeDetails: {
                initialAmount: '',
                expectedChange: {
                type: 'fixed',
                value: ''
                },
                inflationAdjusted: false,
                userPercent: '',
                isSocialSecurity: false
            },
            expenseDetails: {
                initialAmount: '',
                expectedChange: {
                type: 'fixed',
                value: ''
                },
                inflationAdjusted: false,
                userPercent: '',
                isDiscretionary: false
            },
            investDetails: {
                isGlidePath: false,
                strategy: [],
                fixedPercentages: [], 
                glidePathStart: [],
                glidePathEnd: [],
                maximumCash: ''
            },
            rebalanceDetails: {
                isGlidePath: false,
                strategy: [],
                fixedPercentages: [],
                glidePathStart: [],
                glidePathEnd: [],
            }
        });
    } catch (error) {
      console.error("Error creating Event Series:", error);
      alert(`Error creating event series: ${error.message}`);
    }
  };

  return (
    <div>
      <div className="section-header">Event Series Management</div>
      <div>
        <div className="form-group">
          <div className="form-label">Name</div>
          <input
            type="text"
            value={props.newEventSeries.name}
            onChange={(e) =>
              props.setNewEventSeries({
                ...props.newEventSeries,
                name: e.target.value,
              })
            }
            className="input-field flex"
          />
        </div>

        {/* Description Input (Optional) */}
        <div className="form-group">
          <div className="form-label">Description (Optional)</div>
            <input
              placeholder="Description (Optional)"
              type="text"
                      value={props.newEventSeries.description || ''}
              onChange={(e) =>
                props.setNewEventSeries({
                  ...props.newEventSeries,
                  description: e.target.value,
                })
              }
              className="input-field flex"
            />
        </div>

        {/* Start Type Selector */}
        <div className="form-group">
          <div className="form-label">Start Type</div>
            <select
              value={props.newEventSeries.start?.type || ''}
              onChange={(e) =>
                props.setNewEventSeries({
                  ...props.newEventSeries,
                  start: {
                    ...props.newEventSeries.start,
                    type: e.target.value,
                  },
                })
              }
              className="input-field flex margin-bottom"
            >
              <option value="">Select Start Year</option>
              <option value="Distribution">Distribution</option>
              <option value="EventStart">Event Start</option>
              <option value="EventEnd">Event End</option>
            </select>
          
            {props.newEventSeries.start?.type === "Distribution" && (
              <DistributionSelector state={startYearDistribution} />
            )}
            {(props.newEventSeries.start?.type === "EventStart" ||
              props.newEventSeries.start?.type === "EventEnd") && (
              <div className="input-row" style={{ marginBottom: "10px" }}>
                <select
                            value={props.newEventSeries.start.event || ''}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      start: {
                        ...props.newEventSeries.start,
                        event: e.target.value,
                      },
                    })
                  }
                  className="input-field flex"
                >
                  <option value="">Select Event Series</option>
                  {props.eventSeries.map((series) => (
                    <option key={series._id} value={series._id}>
                      {series.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
        </div>

        <div className="form-group">
          <div className="form-label">Duration</div>
          <DistributionSelector state={durationDistribution} />
        </div>
        {/* Event Series Type Selector */}
        <div className="form-group" >
        <div className="form-label">Start Type</div>
          <select
                    value={props.newEventSeries.type || ''}
            onChange={(e) =>
              props.setNewEventSeries({
                ...props.newEventSeries,
                type: e.target.value,
              })
            }
            className="input-field flex"
          >
            <option value="">Select Event Series Type</option>
            <option value="IncomeEventSeries">Income</option>
            <option value="ExpenseEventSeries">Expense</option>
            <option value="InvestEventSeries">Invest</option>
            <option value="RebalanceEventSeries">Rebalance</option>
          </select>
        </div>

        <div className="form-group" >
        {props.newEventSeries.type === "IncomeEventSeries" && (
          <div>
            <div className="section-header">Income Series Fields</div>
            <div className="input-row" style={{ marginBottom: "10px" }}>
              {/* Initial Amount */}
              <input
                placeholder="Initial Amount"
                type="number"
                value={props.newEventSeries.incomeDetails.initialAmount}
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    incomeDetails: {
                      ...props.newEventSeries.incomeDetails,
                      initialAmount: e.target.value,
                    },
                  })
                }
                className="input-field flex"
                required
              />

              {/* Expected Change Type */}
              <select
                value={
                  props.newEventSeries.incomeDetails.expectedChange?.type || ""
                }
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    incomeDetails: {
                      ...props.newEventSeries.incomeDetails,
                      expectedChange: {
                        ...props.newEventSeries.incomeDetails.expectedChange,
                        type: e.target.value,
                      },
                    },
                  })
                }
                className="input-field flex"
              >
                <option value="fixed">Fixed Change</option>
                <option value="uniform">Uniform Distribution Change</option>
                <option value="normal">Normal Distribution Change</option>
              </select>

              {/* Expected Change Value */}
              <input
                placeholder="Change Amount/Percentage"
                type="number"
                value={props.newEventSeries.incomeDetails.expectedChange.value}
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    incomeDetails: {
                      ...props.newEventSeries.incomeDetails,
                      expectedChange: {
                        ...props.newEventSeries.incomeDetails.expectedChange,
                        value: e.target.value,
                      },
                    },
                  })
                }
                className="input-field flex"
                required
              />
            </div>

            <div className="input-row" style={{ marginBottom: "10px" }}>
              {/* Inflation Adjusted Checkbox */}
              <label className="checkbox-container flex">
                <input
                  type="checkbox"
                  checked={props.newEventSeries.incomeDetails.inflationAdjusted}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      incomeDetails: {
                        ...props.newEventSeries.incomeDetails,
                        inflationAdjusted: e.target.checked,
                      },
                    })
                  }
                  style={{ marginRight: "3px" }}
                />
                Inflation Adjusted
              </label>

              {/* User Percent (Optional) */}
              {props.isMarried && (
                <input
                  placeholder="User Percent (Optional)"
                  type="number"
                  value={props.newEventSeries.incomeDetails.userPercent}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      incomeDetails: {
                        ...props.newEventSeries.incomeDetails,
                        userPercent: e.target.value,
                      },
                    })
                  }
                  className="input-field flex"
                />
              )}

              {/* Social Security Checkbox */}
              <label className="checkbox-container flex">
                <input
                  type="checkbox"
                  checked={props.newEventSeries.incomeDetails.isSocialSecurity}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      incomeDetails: {
                        ...props.newEventSeries.incomeDetails,
                        isSocialSecurity: e.target.checked,
                      },
                    })
                  }
                  style={{ marginRight: "3px" }}
                />
                Is Social Security
              </label>
            </div>
          </div>
        )}

        {props.newEventSeries.type === "ExpenseEventSeries" && (
          <div>
            <div className="section-header">Expense Series Fields</div>
            <div className="input-row" style={{ marginBottom: "10px" }}>
              {/* Initial Amount */}
              <input
                placeholder="Initial Amount"
                type="number"
                value={props.newEventSeries.expenseDetails?.initialAmount || ""}
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    expenseDetails: {
                      ...props.newEventSeries.expenseDetails,
                      initialAmount: e.target.value,
                    },
                  })
                }
                className="input-field flex"
                required
              />

              {/* Expected Change Type */}
              <select
                value={props.newEventSeries.expenseDetails.expectedChange.type}
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    expenseDetails: {
                      ...props.newEventSeries.expenseDetails,
                      expectedChange: {
                        ...props.newEventSeries.expenseDetails.expectedChange,
                        type: e.target.value,
                      },
                    },
                  })
                }
                className="input-field flex"
              >
                <option value="fixed">Fixed Change</option>
                <option value="uniform">Uniform Distribution Change</option>
                <option value="normal">Normal Distribution Change</option>
              </select>

              {/* Expected Change Value */}
              <input
                placeholder="Change Amount/Percentage"
                type="number"
                value={props.newEventSeries.expenseDetails.expectedChange.value?.value || ""}
                onChange={(e) =>
                  props.setNewEventSeries({
                    ...props.newEventSeries,
                    expenseDetails: {
                      ...props.newEventSeries.expenseDetails,
                      expectedChange: {
                        ...props.newEventSeries.expenseDetails.expectedChange,
                        value: {
                          ...(props.newEventSeries.expenseDetails.expectedChange.value || { type: "fixed" }),
                          value: parseFloat(e.target.value),
                        },
                      },
                    },
                  })
                }
                className="input-field flex"
                required
            />
            </div>

            <div className="input-row" style={{ marginBottom: "10px" }}>
              {/* Inflation Adjusted Checkbox */}
              <label className="checkbox-container flex">
                <input
                  type="checkbox"
                  checked={
                    props.newEventSeries.expenseDetails.inflationAdjusted
                  }
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      expenseDetails: {
                        ...props.newEventSeries.expenseDetails,
                        inflationAdjusted: e.target.checked,
                      },
                    })
                  }
                  style={{ marginRight: "3px" }}
                />
                Inflation Adjusted
              </label>

              {/* User Percent (Optional) */}
              {props.isMarried && (
                <input
                  placeholder="User Percent (Optional)"
                  type="number"
                  value={props.newEventSeries.expenseDetails.userPercent}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      expenseDetails: {
                        ...props.newEventSeries.expenseDetails,
                        userPercent: e.target.value,
                      },
                    })
                  }
                  className="input-field flex"
                />
              )}

              {/* Social Security Checkbox */}
              <label className="checkbox-container flex">
                <input
                  type="checkbox"
                  checked={props.newEventSeries.expenseDetails.isDiscretionary}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      expenseDetails: {
                        ...props.newEventSeries.expenseDetails,
                        isDiscretionary: e.target.checked,
                      },
                    })
                  }
                  style={{ marginRight: "3px" }}
                />
                Discretionary
              </label>
            </div>
          </div>
        )}

        {props.newEventSeries.type === "InvestEventSeries" && (
          <div>
            <div className="section-header">Invest Series Fields</div>
            <div>
              {/* Glide Path Toggle */}
              <div className="input-row" style={{ marginBottom: "10px" }}>
                <label className="checkbox-container flex">
                  <input
                    type="checkbox"
                    checked={props.newEventSeries.investDetails.isGlidePath}
                    onChange={(e) =>
                      props.setNewEventSeries({
                        ...props.newEventSeries,
                        investDetails: {
                          ...props.newEventSeries.investDetails,
                          isGlidePath: e.target.checked,
                          // Reset opposite type's percentages when switching
                          ...(e.target.checked
                            ? { fixedPercentages: [] }
                            : { glidePathStart: [], glidePathEnd: [] }),
                        },
                      })
                    }
                    style={{ marginRight: "3px" }}
                  />
                  Use Glide Path
                </label>

                {/* Maximum Cash Input */}
                <input
                  placeholder="Maximum Cash Amount"
                  type="number"
                  value={props.newEventSeries.rebalanceDetails.maximumCash}
                  onChange={(e) =>
                    props.setNewEventSeries({
                      ...props.newEventSeries,
                      rebalanceDetails: {
                        ...props.newEventSeries.rebalanceDetails,
                        maximumCash: e.target.value,
                      },
                    })
                  }
                  className="input-field flex"
                  required
                />
              </div>

              {/* Investment Strategy Selection */}
              <div className="form-group">
                <div className="form-label">
                  Select Investments for Strategy
                </div>
                <div
                  className="input-row"
                  style={{ marginBottom: "10px", flexWrap: "wrap" }}
                >
                  {props.investments.map((investment) => (
                    <label
                      key={investment._id}
                      className="checkbox-container flex"
                      style={{ marginRight: "10px" }}
                    >
                      <input
                        type="checkbox"
                        checked={props.newEventSeries.investDetails.strategy.some(
                          (strategyInv) => strategyInv === investment._id
                        )}
                        onChange={(e) =>
                          props.setNewEventSeries({
                            ...props.newEventSeries,
                            investDetails: {
                              ...props.newEventSeries.investDetails,
                              strategy: e.target.checked
                                ? [
                                    ...props.newEventSeries.investDetails
                                      .strategy,
                                    investment._id,
                                  ]
                                : props.newEventSeries.investDetails.strategy.filter(
                                    (invId) => invId !== investment._id
                                  ),
                            },
                          })
                        }
                      />
                      {investment.name}
                    </label>
                  ))}
                </div>
              </div>

              {/* Fixed Percentages or Glide Path Inputs */}
              {!props.newEventSeries.investDetails.isGlidePath ? (
                <div className="form-group">
                  <div className="form-label">
                    Fixed Percentages for Selected Investments
                  </div>
                  {props.newEventSeries.investDetails.strategy.map(
                    (investmentId, index) => {
                      const investment = props.investments.find(
                        (inv) => inv._id === investmentId
                      );
                      return (
                        <div
                          key={investmentId}
                          className="input-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <input
                            placeholder={`${investment.name} Percentage`}
                            type="number"
                            value={
                              props.newEventSeries.investDetails
                                .fixedPercentages[index] || ""
                            }
                            onChange={(e) => {
                              const newPercentages = [
                                ...(props.newEventSeries.investDetails
                                  .fixedPercentages || []),
                              ];
                              newPercentages[index] = Number(e.target.value);

                              props.setNewEventSeries({
                                ...props.newEventSeries,
                                investDetails: {
                                  ...props.newEventSeries.investDetails,
                                  fixedPercentages: newPercentages,
                                },
                              });
                            }}
                            className="input-field flex"
                            min="0"
                            max="100"
                          />
                        </div>
                      );
                    }
                  )}
                  <div className="form-label">
                    Total Percentage:{" "}
                    {(props.newEventSeries.investDetails.fixedPercentages || [])
                      .reduce((sum, p) => sum + (Number(p) || 0), 0)
                      .toFixed(2)}
                    %
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <div className="form-label">Glide Path Percentages</div>
                  {/* Start Year Percentages */}
                  <div className="form-label">Initial Percentages</div>
                  {props.newEventSeries.investDetails.strategy.map(
                    (investmentId, index) => {
                      const investment = props.investments.find(
                        (inv) => inv._id === investmentId
                      );
                      return (
                        <div
                          key={investmentId}
                          className="input-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <input
                            placeholder={`${investment.name} Initial Percentage`}
                            type="number"
                            value={
                              props.newEventSeries.investDetails.glidePathStart[
                                index
                              ] || ""
                            }
                            onChange={(e) => {
                              const newStartPercentages = [
                                ...(props.newEventSeries.investDetails
                                  .glidePathStart || []),
                              ];
                              newStartPercentages[index] = Number(
                                e.target.value
                              );

                              props.setNewEventSeries({
                                ...props.newEventSeries,
                                investDetails: {
                                  ...props.newEventSeries.investDetails,
                                  glidePathStart: newStartPercentages,
                                },
                              });
                            }}
                            className="input-field flex"
                            min="0"
                            max="100"
                          />
                        </div>
                      );
                    }
                  )}
                  <div className="form-label">
                    Total Initial Percentage:{" "}
                    {(props.newEventSeries.investDetails.glidePathStart || [])
                      .reduce((sum, p) => sum + (Number(p) || 0), 0)
                      .toFixed(2)}
                    %{/* End Year Percentages */}
                    <div className="form-label">Final Percentages</div>
                    {props.newEventSeries.investDetails.strategy.map(
                      (investmentId, index) => {
                        const investment = props.investments.find(
                          (inv) => inv._id === investmentId
                        );
                        return (
                          <div
                            key={investmentId}
                            className="input-row"
                            style={{ marginBottom: "10px" }}
                          >
                            <input
                              placeholder={`${investment.name} Final Percentage`}
                              type="number"
                              value={
                                props.newEventSeries.investDetails.glidePathEnd[
                                  index
                                ] || ""
                              }
                              onChange={(e) => {
                                const newEndPercentages = [
                                  ...(props.newEventSeries.investDetails
                                    .glidePathEnd || []),
                                ];
                                newEndPercentages[index] = Number(
                                  e.target.value
                                );

                                props.setNewEventSeries({
                                  ...props.newEventSeries,
                                  investDetails: {
                                    ...props.newEventSeries.investDetails,
                                    glidePathEnd: newEndPercentages,
                                  },
                                });
                              }}
                              className="input-field flex"
                              min="0"
                              max="100"
                            />
                          </div>
                        );
                      }
                    )}
                    <div className="form-label">
                      Total Final Percentage:{" "}
                      {(props.newEventSeries.investDetails.glidePathEnd || [])
                        .reduce((sum, p) => sum + (Number(p) || 0), 0)
                        .toFixed(2)}
                      %
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {props.newEventSeries.type === "RebalanceEventSeries" && (
          <div>
            <div className="section-header">Rebalance Series Fields</div>
            <div>
              {/* Glide Path Toggle */}
              <div className="input-row" style={{ marginBottom: "10px" }}>
                <label className="checkbox-container flex">
                  <input
                    type="checkbox"
                    checked={props.newEventSeries.rebalanceDetails.isGlidePath}
                    onChange={(e) =>
                      props.setNewEventSeries({
                        ...props.newEventSeries,
                        rebalanceDetails: {
                          ...props.newEventSeries.rebalanceDetails,
                          isGlidePath: e.target.checked,
                          // Reset opposite type's percentages when switching
                          ...(e.target.checked
                            ? { fixedPercentages: [] }
                            : { glidePathStart: [], glidePathEnd: [] }),
                        },
                      })
                    }
                    style={{ marginRight: "3px" }}
                  />
                  Use Glide Path
                </label>
              </div>

              {/* Investment Strategy Selection */}
              <div className="form-group">
                <div className="form-label">
                  Select Investments for Strategy
                </div>
                <div
                  className="input-row"
                  style={{ marginBottom: "10px", flexWrap: "wrap" }}
                >
                  {props.investments.map((investment) => (
                    <label
                      key={investment._id}
                      className="checkbox-container flex"
                      style={{ marginRight: "10px" }}
                    >
                      <input
                        type="checkbox"
                        checked={props.newEventSeries.rebalanceDetails.strategy.some(
                          (strategyInv) => strategyInv === investment._id
                        )}
                        onChange={(e) =>
                          props.setNewEventSeries({
                            ...props.newEventSeries,
                            rebalanceDetails: {
                              ...props.newEventSeries.rebalanceDetails,
                              strategy: e.target.checked
                                ? [
                                    ...props.newEventSeries.rebalanceDetails
                                      .strategy,
                                    investment._id,
                                  ]
                                : props.newEventSeries.rebalanceDetails.strategy.filter(
                                    (invId) => invId !== investment._id
                                  ),
                            },
                          })
                        }
                      />
                      {investment.name}
                    </label>
                  ))}
                </div>
              </div>

              {/* Fixed Percentages or Glide Path Inputs */}
              {!props.newEventSeries.rebalanceDetails.isGlidePath ? (
                <div className="form-group">
                  <div className="form-label">
                    Fixed Percentages for Selected Investments
                  </div>
                  {props.newEventSeries.rebalanceDetails.strategy.map(
                    (investmentId, index) => {
                      const investment = props.investments.find(
                        (inv) => inv._id === investmentId
                      );
                      return (
                        <div
                          key={investmentId}
                          className="input-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <input
                            placeholder={`${investment.name} Percentage`}
                            type="number"
                            value={
                              props.newEventSeries.rebalanceDetails
                                .fixedPercentages[index] || ""
                            }
                            onChange={(e) => {
                              const newPercentages = [
                                ...(props.newEventSeries.rebalanceDetails
                                  .fixedPercentages || []),
                              ];
                              newPercentages[index] = Number(e.target.value);

                              props.setNewEventSeries({
                                ...props.newEventSeries,
                                rebalanceDetails: {
                                  ...props.newEventSeries.rebalanceDetails,
                                  fixedPercentages: newPercentages,
                                },
                              });
                            }}
                            className="input-field flex"
                            min="0"
                            max="100"
                          />
                        </div>
                      );
                    }
                  )}
                  <div className="form-label">
                    Total Percentage:{" "}
                    {(
                      props.newEventSeries.rebalanceDetails.fixedPercentages ||
                      []
                    )
                      .reduce((sum, p) => sum + (Number(p) || 0), 0)
                      .toFixed(2)}
                    %
                  </div>
                </div>
              ) : (
                <div className="form-group">
                  <div className="form-label">Glide Path Percentages</div>
                  {/* Start Year Percentages */}
                  <div className="form-label">Initial Percentages</div>
                  {props.newEventSeries.rebalanceDetails.strategy.map(
                    (investmentId, index) => {
                      const investment = props.investments.find(
                        (inv) => inv._id === investmentId
                      );
                      return (
                        <div
                          key={investmentId}
                          className="input-row"
                          style={{ marginBottom: "10px" }}
                        >
                          <input
                            placeholder={`${investment.name} Initial Percentage`}
                            type="number"
                            value={
                              props.newEventSeries.rebalanceDetails
                                .glidePathStart[index] || ""
                            }
                            onChange={(e) => {
                              const newStartPercentages = [
                                ...(props.newEventSeries.rebalanceDetails
                                  .glidePathStart || []),
                              ];
                              newStartPercentages[index] = Number(
                                e.target.value
                              );

                              props.setNewEventSeries({
                                ...props.newEventSeries,
                                rebalanceDetails: {
                                  ...props.newEventSeries.rebalanceDetails,
                                  glidePathStart: newStartPercentages,
                                },
                              });
                            }}
                            className="input-field flex"
                            min="0"
                            max="100"
                          />
                        </div>
                      );
                    }
                  )}
                  <div className="form-label">
                    Total Initial Percentage:{" "}
                    {(
                      props.newEventSeries.rebalanceDetails.glidePathStart || []
                    )
                      .reduce((sum, p) => sum + (Number(p) || 0), 0)
                      .toFixed(2)}
                    %{/* End Year Percentages */}
                    <div className="form-label">Final Percentages</div>
                    {props.newEventSeries.rebalanceDetails.strategy.map(
                      (investmentId, index) => {
                        const investment = props.investments.find(
                          (inv) => inv._id === investmentId
                        );
                        return (
                          <div
                            key={investmentId}
                            className="input-row"
                            style={{ marginBottom: "10px" }}
                          >
                            <input
                              placeholder={`${investment.name} Final Percentage`}
                              type="number"
                              value={
                                props.newEventSeries.rebalanceDetails
                                  .glidePathEnd[index] || ""
                              }
                              onChange={(e) => {
                                const newEndPercentages = [
                                  ...(props.newEventSeries.rebalanceDetails
                                    .glidePathEnd || []),
                                ];
                                newEndPercentages[index] = Number(
                                  e.target.value
                                );

                                props.setNewEventSeries({
                                  ...props.newEventSeries,
                                  rebalanceDetails: {
                                    ...props.newEventSeries.rebalanceDetails,
                                    glidePathEnd: newEndPercentages,
                                  },
                                });
                              }}
                              className="input-field flex"
                              min="0"
                              max="100"
                            />
                          </div>
                        );
                      }
                    )}
                    <div className="form-label">
                      Total Final Percentage:{" "}
                      {(
                        props.newEventSeries.rebalanceDetails.glidePathEnd || []
                      )
                        .reduce((sum, p) => sum + (Number(p) || 0), 0)
                        .toFixed(2)}
                      %
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        </div>

        <button
          type="button"
          onClick={handleAddEventSeries}
          className="button secondary"
        >
          {" "}
          Add Event Series{" "}
        </button>
      </div>

      {/* Event Series List */}
      <div className="form-group">
        <div className="form-label">Your Event Series</div>
        {props.eventSeries.length === 0 ? (
          <p>No event series added yet.</p>
        ) : (
          <div className="event-series-list">
            {props.eventSeries.map((series, index) => (
              <div key={series.id || index} className="event-series-item">
                <div>
                  <strong>{series.name || "Unamed Series"}</strong>
                  <div>
                    Type: {series.type || "Unknown"}
                    {series.start && ` - Start: ${series.start.type}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleRemoveEventSeries(series.id || series._id)
                  }
                  className="button secondary danger no-margin"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
