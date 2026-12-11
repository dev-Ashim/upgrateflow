import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const KEY = 'upgrateflow.session';

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s?.userId ? s : null;
  } catch {
    return null;
  }
}

// Demo session only: it remembers which demo user signed in on this browser. No password is stored.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(read);

  const login = userId => {
    const s = { userId, at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(s));
    setSession(s);
  };
  const logout = () => {
    localStorage.removeItem(KEY);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ session, isAuthenticated: Boolean(session), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
