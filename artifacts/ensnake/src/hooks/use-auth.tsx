import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from "react";
import { useLocation } from "wouter";

export interface AuthContextType {
  token: string | null;
  role: "admin" | "affiliate" | null;
  affiliateId: number | null;
  setToken: (token: string | null) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(localStorage.getItem("ensnake_token"));
  const [, setLocation] = useLocation();

  const parseToken = (t: string | null) => {
    if (!t) return { role: null, affiliateId: null };
    try {
      const payload = JSON.parse(atob(t.split('.')[1]));
      return { role: payload.role || null, affiliateId: payload.affiliateId || null };
    } catch {
      return { role: null, affiliateId: null };
    }
  };

  const { role, affiliateId } = parseToken(token);

  const setToken = useCallback((newToken: string | null) => {
    if (newToken) {
      localStorage.setItem("ensnake_token", newToken);
    } else {
      localStorage.removeItem("ensnake_token");
    }
    setTokenState(newToken);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setLocation("/login");
  }, [setToken, setLocation]);

  return (
    <AuthContext.Provider
      value={{
        token,
        role: role as "admin" | "affiliate" | null,
        affiliateId,
        setToken,
        logout,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
