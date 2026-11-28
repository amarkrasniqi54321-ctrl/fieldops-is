"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { fieldOpsClient, type LoginInput, type UserSummary } from "@/lib/api";

interface Session {
  accessToken: string;
  user: UserSummary;
}

interface AuthContextValue {
  session: Session | null;
  login(input: LoginInput): Promise<void>;
  logout(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      async login(input) {
        const result = await fieldOpsClient.login(input);
        setSession({ accessToken: result.accessToken, user: result.user });
      },
      logout() {
        fieldOpsClient.logout();
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
