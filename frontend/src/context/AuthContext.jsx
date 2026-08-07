import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("profile");
    const token = localStorage.getItem("token");
    if (stored && token) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        // ignore malformed storage
      }
    }
    setReady(true);
  }, []);

  function login({ token, profile }) {
    localStorage.setItem("token", token);
    localStorage.setItem("profile", JSON.stringify(profile));
    // The spec asks for the phone number to be saved to localStorage.
    if (profile.phone) localStorage.setItem("phoneNumber", profile.phone);
    setUser(profile);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("profile");
    localStorage.removeItem("phoneNumber");
    setUser(null);
  }

  function updateProfile(patch) {
    setUser((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem("profile", JSON.stringify(next));
      return next;
    });
  }

  return (
    <AuthContext.Provider
      value={{ user, ready, login, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
