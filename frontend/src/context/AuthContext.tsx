import React, { createContext, useContext, useState } from 'react';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'DOCTOR' | 'STAFF';
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_USER: User = {
  id: 'demo_admin',
  name: 'Dr. Jeba Alan (Demo)',
  email: 'doctor@shinearkdental.com',
  role: 'ADMIN',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Auto-enter Demo Mode so the live prototype opens straight into the dashboard
  const [user, setUser] = useState<User | null>(DEMO_USER);
  const [loading] = useState(false);

  async function login(email: string, _password: string) {
    setUser({
      ...DEMO_USER,
      email: email || DEMO_USER.email,
    });
  }

  function logout() {
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
