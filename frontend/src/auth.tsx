import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, TOKEN_KEY, formatError } from "./api";

export type User = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "resident";
};

type AuthContextType = {
  user: User | null | undefined; // undefined = loading, null = logged out
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        if (!token) {
          setUser(null);
          return;
        }
        const { data } = await api.get("/auth/me");
        setUser(data);
      } catch {
        await AsyncStorage.removeItem(TOKEN_KEY);
        setUser(null);
      }
    })();
  }, []);

  async function login(email: string, password: string) {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
    } catch (e) {
      throw new Error(formatError(e));
    }
  }

  async function register(name: string, email: string, password: string) {
    try {
      const { data } = await api.post("/auth/register", { name, email, password });
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
    } catch (e) {
      throw new Error(formatError(e));
    }
  }

  async function logout() {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
