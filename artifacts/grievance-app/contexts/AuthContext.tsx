import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type UserRole = "citizen" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; role?: string }>;
  register: (name: string, email: string, phone: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USERS_KEY = "pgms_users";
const SESSION_KEY = "pgms_session";

const SEED_USERS: (User & { password: string })[] = [
  {
    id: "admin_001",
    name: "Raj Kumar (Admin)",
    email: "admin@gov.in",
    phone: "9999000001",
    address: "District Collectorate, New Delhi",
    role: "admin",
    password: "admin123",
  },
  {
    id: "user_001",
    name: "Priya Sharma",
    email: "priya@example.com",
    phone: "9876543210",
    address: "12, MG Road, Bengaluru",
    role: "citizen",
    password: "password123",
  },
];

async function getUsers(): Promise<(User & { password: string })[]> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  if (!raw) {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    return SEED_USERS;
  }
  return JSON.parse(raw);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  async function login(email: string, password: string) {
    const users = await getUsers();
    const found = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) return { success: false, error: "Invalid email or password." };
    const { password: _pw, ...userData } = found;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(userData));
    setUser(userData);
    return { success: true, role: userData.role };
  }

  async function register(name: string, email: string, phone: string, password: string) {
    const users = await getUsers();
    if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { success: false, error: "Email already registered." };
    }
    const newUser: User & { password: string } = {
      id: `user_${Date.now()}`,
      name,
      email,
      phone,
      address: "",
      role: "citizen",
      password,
    };
    const updated = [...users, newUser];
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
    const { password: _pw, ...userData } = newUser;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(userData));
    setUser(userData);
    return { success: true };
  }

  async function logout() {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
