import React, { useEffect, useState } from "react";
import { useUser } from "../UserContext";

const Profile = () => {
  const { user, scenarios } = useUser();

  console.log("all scenarios: ", scenarios)

  if (!user) {
    return <div>Please log in to view your profile.</div>;
  }

  const userScenarios = (scenarios || []).filter(
    (scenario) => scenario.owner === user.email
  );

  console.log("user scenarios: ", userScenarios)

  return (
    <div>
      <h2>Your Profile</h2>
      <p><strong>Name:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email}</p>

      <h3>Your Scenarios</h3>
      {(!scenarios || scenarios.length === 0) ? (
        <p>No scenarios found.</p>
      ) : (
        <ul>
          {userScenarios.map((scenario) => (
            <li key={scenario._id || scenario.id}>{scenario.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Profile;