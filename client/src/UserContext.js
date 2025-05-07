import React, { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user")));
  const [scenarios, setScenarios] = useState([]);
  const navigate = useNavigate(); 

  const logout = () => {
    setUser(null);
    setScenarios([]);
    navigate("/login");
  };

  return (
    <UserContext.Provider value={{ user, setUser, scenarios, setScenarios, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);