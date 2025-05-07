import React, { useEffect, useState } from "react";
import { useUser } from "../UserContext";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  const { user, scenarios, setScenarios, logout } = useUser();
  const [yamlFiles, setYamlFiles] = useState([]);
  const [shareEmail, setShareEmail] = useState('');
  const [readChecked, setReadChecked] = useState(false);
  const [writeChecked, setWriteChecked] = useState(false);
  const [readAccess, setReadAccess] = useState([]);
  const [writeAccess, setWriteAccess] = useState([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('');

  if (!user) {
    return <div>Please log in to view your profile.</div>;
  }

  const userScenarios = scenarios || [];
  const userEmail = user.email.trim().toLowerCase();

  const editableScenarios = userScenarios.filter(
    scenario =>
      scenario.owner?.trim().toLowerCase() === userEmail ||
      (scenario.writeAccess && scenario.writeAccess.map(e => e.trim().toLowerCase()).includes(userEmail))
  );
  
  const viewOnlyScenarios = userScenarios.filter(
    scenario =>
      !(
        scenario.owner?.trim().toLowerCase() === userEmail ||
        (scenario.writeAccess && scenario.writeAccess.map(e => e.trim().toLowerCase()).includes(userEmail))
      ) &&
      scenario.readAccess &&
      scenario.readAccess.map(e => e.trim().toLowerCase()).includes(userEmail)
  );

  const selectedScenario = userScenarios.find(
    s => (s._id || s.id) === selectedScenarioId
  );

  const fetchScenarios = async () => {
    if (!user || !user.email) return;
    const cleanUserEmail = user.email.trim().toLowerCase();
    const response = await axios.get(
      `http://localhost:8000/test/Scenario?userEmail=${encodeURIComponent(cleanUserEmail)}`
    );
    setScenarios(response.data);
  };

  useEffect(() => {
    const files = JSON.parse(localStorage.getItem('uploadedYamlFiles')) || [];
    setYamlFiles(files);
  }, []);

  useEffect(() => {
    if (selectedScenario) {
      setReadAccess(selectedScenario.readAccess || []);
      setWriteAccess(selectedScenario.writeAccess || []);
    } else {
      setReadAccess([]);
      setWriteAccess([]);
    }
  }, [selectedScenario]);

  return (
    <div>
      <h2>Your Profile</h2>
      <p><strong>Name:</strong> {user.name}</p>
      <p><strong>Email:</strong> {user.email}</p>

      <h3>Your Scenarios</h3>
      {userScenarios.length === 0 ? (
        <p>No scenarios found.</p>
      ) : (
        <select
          value={selectedScenarioId}
          onChange={e => setSelectedScenarioId(e.target.value)}
        >
          <option value="">-- Select a Scenario --</option>
          {userScenarios.map((scenario) => (
            <option key={scenario._id || scenario.id} value={scenario._id || scenario.id}>
              {scenario.name}
            </option>
          ))}
        </select>
      )}

      <h3>Your Uploaded State Tax YAML Files</h3>
      {yamlFiles.length === 0 ? (
        <p>No state tax YAML files uploaded.</p>
      ) : (
        <ul>
          {yamlFiles.map((file, idx) => (
            <li key={file.name || idx}>{file.name}</li>
          ))}
        </ul>
      )}

    <h3>Share Scenario Access</h3>
    {selectedScenario ? (
      <div>
        <label> Email: </label>
        <input type="email" value={shareEmail} onChange={e => setShareEmail(e.target.value)} />
        <label>
          <input
            type="checkbox"
            checked={readChecked}
            onChange={e => setReadChecked(e.target.checked)}
          />
          Read Access
        </label>
        <label>
          <input
            type="checkbox"
            checked={writeChecked}
            onChange={e => setWriteChecked(e.target.checked)}
          />
          Write Access
        </label>
        <button
          onClick={async () => {
            // Update local state
            let newReadAccess = readAccess;
            let newWriteAccess = writeAccess;
            const cleanEmail = shareEmail.trim().toLowerCase();
            if (readChecked && !readAccess.includes(cleanEmail)) newReadAccess = [...readAccess, cleanEmail];
            if (writeChecked && !writeAccess.includes(cleanEmail)) newWriteAccess = [...writeAccess, cleanEmail];
            setReadAccess(newReadAccess);
            setWriteAccess(newWriteAccess);
            setShareEmail('');
            setReadChecked(false);
            setWriteChecked(false);

            // Update backend
            if (selectedScenario) {
              try {
                await axios.post(
                  `http://localhost:8000/test/Scenario/${selectedScenario._id}/access`,
                  { readAccess: newReadAccess, writeAccess: newWriteAccess }
                );
                await fetchScenarios();
                alert("Access updated!");
              } catch (error) {
                console.error(error);
                alert("Failed to update access.");
              }
            }
          }}
        >
          Add Access
        </button>
        <div>
          <strong>Read Access:</strong> {readAccess.join(', ')}
        </div>
        <div>
          <strong>Write Access:</strong> {writeAccess.join(', ')}
        </div>
      </div>
    ) : (
      <p>Select a scenario above to share access.</p>
    )}

    <h3>Your Editable Scenarios</h3>
    {editableScenarios.length === 0 ? (
      <p>No editable scenarios found.</p>
    ) : (
      <ul>
        {editableScenarios.map((scenario) => (
          <ul key={scenario._id || scenario.id}>{scenario.name}</ul>
        ))}
      </ul>
    )}

    <h3>Your View Only Scenarios</h3>
    {viewOnlyScenarios.length === 0 ? (
      <p>No view only scenarios found.</p>
    ) : (
      <ul>
        {viewOnlyScenarios.map((scenario) => (
          <ul key={scenario._id || scenario.id}>{scenario.name}</ul>
        ))}
      </ul>
    )}

    <button onClick={logout} className="button secondary"> Log Out </button>

    </div>
  );
};

export default Profile;