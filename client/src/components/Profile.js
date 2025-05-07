import React, { useEffect, useState } from "react";
import { useUser } from "../UserContext";
import axios from "axios";
import "../stylesheets/Profile.css";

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

      <div className="profile-card">
        <h3 className="section-title">Your Scenarios</h3>
        {userScenarios.length === 0 ? (
          <p className="empty-message">No scenarios found.</p>
        ) : (
          <div className="select-container">
            <select
              value={selectedScenarioId}
              onChange={e => setSelectedScenarioId(e.target.value)}
              className="scenario-select"
            >
              <option value="">-- Select a Scenario --</option>
              {userScenarios.map((scenario) => (
                <option key={scenario._id || scenario.id} value={scenario._id || scenario.id}>
                  {scenario.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="profile-card">
        <h3 className="section-title">Your Uploaded State Tax YAML Files</h3>
        {yamlFiles.length === 0 ? (
          <p className="empty-message">No state tax YAML files uploaded.</p>
        ) : (
          <ul className="yaml-files-list">
            {yamlFiles.map((file, idx) => (
              <li key={file.name || idx} className="yaml-file-item">
                <span className="file-name">{file.name}</span>
                <span className="file-type">YAML</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="share-access-section">
        <h3>Share Scenario Access</h3>
        {selectedScenario ? (
          <div className="share-form-container">
            <div className="share-input-group">
              <label className="share-label">Email: </label>
              <input 
                type="email" 
                value={shareEmail} 
                onChange={e => setShareEmail(e.target.value)} 
                className="share-input"
                placeholder="Enter email address"
              />
            </div>
            
            <div className="access-options">
              <label className="access-checkbox">
                <input
                  type="checkbox"
                  checked={readChecked}
                  onChange={e => setReadChecked(e.target.checked)}
                />
                <span className="checkbox-text">Read Access</span>
              </label>
              <label className="access-checkbox">
                <input
                  type="checkbox"
                  checked={writeChecked}
                  onChange={e => setWriteChecked(e.target.checked)}
                />
                <span className="checkbox-text">Write Access</span>
              </label>
            </div>
            
            <button
              onClick={async () => {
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
              }}
              className="share-button"
              disabled={!shareEmail || (!readChecked && !writeChecked)}
            >
              Add Access
            </button>
            
            <div className="current-access">
              <div className="access-panel">
                <h4>Read Access</h4>
                {readAccess.length > 0 ? (
                  <ul className="access-list">
                    {readAccess.map(email => (
                      <li key={email} className="access-item">
                        <span className="email-text">{email}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no-access">No read access granted</p>
                )}
              </div>
              
              <div className="access-panel">
                <h4>Write Access</h4>
                {writeAccess.length > 0 ? (
                  <ul className="access-list">
                    {writeAccess.map(email => (
                      <li key={email} className="access-item">
                        <span className="email-text">{email}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no-access">No write access granted</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="no-scenario-selected">Select a scenario above to share access.</p>
        )}
      </div>

      <div className="profile-card">
      <h3 className="section-title">Your Editable Scenarios</h3>
      {editableScenarios.length === 0 ? (
        <p className="empty-message">No editable scenarios found.</p>
      ) : (
        <ul className="scenarios-list">
          {editableScenarios.map((scenario) => (
            <li key={scenario._id || scenario.id} className="scenario-item">
              <span className="scenario-name">{scenario.name}</span>
              <span className="scenario-badge editable">Editable</span>
            </li>
          ))}
        </ul>
      )}
    </div>

    <div className="profile-card">
      <h3 className="section-title">Your View Only Scenarios</h3>
      {editableScenarios.length === 0 ? (
        <p className="empty-message">No view only scenarios found.</p>
      ) : (
        <ul className="scenarios-list">
          {viewOnlyScenarios.map((scenario) => (
            <li key={scenario._id || scenario.id} className="scenario-item">
              <span className="scenario-name">{scenario.name}</span>
              <span className="scenario-badge editable">Editable</span>
            </li>
          ))}
        </ul>
      )}
    </div>

    <button onClick={logout} className="button secondary"> Log Out </button>

    </div>
  );
};

export default Profile;