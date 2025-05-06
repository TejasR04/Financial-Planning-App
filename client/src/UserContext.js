import React, { createContext, useContext, useState } from "react";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user")));
  const [scenarios, setScenarios] = useState([]);

  return (
    <UserContext.Provider value={{ user, setUser, scenarios, setScenarios }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);