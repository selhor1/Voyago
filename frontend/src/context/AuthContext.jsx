import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("voyago_token");
    if (!token) {
      setReady(true);
      return;
    }
    api
      .get("/api/auth/me")
      .then((response) => setUser(response.data.data))
      .catch(() => {
        localStorage.removeItem("voyago_token");
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      async login(email, password) {
        const response = await api.post("/api/auth/login", { email, password });
        localStorage.setItem("voyago_token", response.data.data.token);
        setUser(response.data.data.user);
        return response.data.data.user;
      },
      async register(payload) {
        const response = await api.post("/api/auth/register", payload);
        localStorage.setItem("voyago_token", response.data.data.token);
        setUser(response.data.data.user);
        return response.data.data.user;
      },
      logout() {
        localStorage.removeItem("voyago_token");
        setUser(null);
      },
    }),
    [user, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
