import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { api, setAuthToken, setUnauthorizedHandler } from "../lib/api";
import { clearSession, getSession, saveSession } from "../storage/authStorage";

import type { Session, UserRole } from "../types/auth";

// Roles that may use the ticket scanner (same as the website's Check-in page).
export const SCANNER_ROLES: UserRole[] = ["EVENT_ADMIN", "ORGANIZER", "PLATFORM_ADMIN"];

type AuthResponse = { token: string; user: Session["user"] };

type AuthContextValue = {
  session: Session | null;
  isRestoring: boolean;
  signIn: (email: string, password: string) => Promise<Session["user"]>;
  register: (input: {
    email: string;
    password: string;
    fullName: string;
    role: "ATTENDEE" | "ORGANIZER";
  }) => Promise<Session["user"]>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    await clearSession();
    setSession(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    getSession()
      .then((stored) => {
        if (stored) {
          setAuthToken(stored.token);
          setSession(stored);
        }
      })
      .finally(() => setIsRestoring(false));
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  async function start(data: AuthResponse) {
    const next: Session = { token: data.token, user: data.user };
    setAuthToken(next.token);
    await saveSession(next);
    setSession(next);
    return next.user;
  }

  async function signIn(email: string, password: string) {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email: email.trim().toLowerCase(), password },
    });
    return start(data);
  }

  async function register(input: { email: string; password: string; fullName: string; role: "ATTENDEE" | "ORGANIZER" }) {
    const data = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { ...input, email: input.email.trim().toLowerCase() },
    });
    return start(data);
  }

  return (
    <AuthContext.Provider value={{ session, isRestoring, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
