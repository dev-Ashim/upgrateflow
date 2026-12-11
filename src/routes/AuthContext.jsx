import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const KEY = 'upgrateflow.session';

// Demo session only. It remembers that someone signed in on this browser. No password is stored.
export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem(KEY) === '1');

  const login = () => {
    localStorage.setItem(KEY, '1');
    setIsAuthenticated(true);
  };
  const logout = () => {
    localStorage.removeItem(KEY);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
