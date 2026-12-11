"use client";

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { setSessionExpiredHandler } from "@/lib/api/client";
import { authApi } from "../api/auth.api";
import type { LoginInput, RegisterInput } from "../schemas/auth.schema";
import type { AuthStatus, User } from "../types/auth.types";

export interface AuthContextValue {
    user: User | null;
    status: AuthStatus;
    login: (input: LoginInput) => Promise<void>;
    register: (input: RegisterInput) => Promise<void>;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [status, setStatus] = useState<AuthStatus>("loading");

    const startSession = useCallback((nextUser: User) => {
        setUser(nextUser);
        setStatus("authenticated");
    }, []);

    const endSession = useCallback(() => {
        setUser(null);
        setStatus("unauthenticated");
    }, []);

    // On first load, ask the API whether the cookies still hold a valid session.
    useEffect(() => {
        let cancelled = false;

        async function restoreSession() {
            try {
                const { user: currentUser } = await authApi.me();
                if (!cancelled) startSession(currentUser);
            } catch {
                if (!cancelled) endSession();
            }
        }

        restoreSession();
        return () => {
            cancelled = true;
        };
    }, [startSession, endSession]);

    // If the session dies while the user is using the app, send them back to login.
    useEffect(() => {
        setSessionExpiredHandler(endSession);
        return () => setSessionExpiredHandler(null);
    }, [endSession]);

    // login and register let errors travel up to the form, which shows them to the user.
    const login = useCallback(
        async (input: LoginInput) => {
            const { user: loggedInUser } = await authApi.login(input);
            startSession(loggedInUser);
        },
        [startSession]
    );

    const register = useCallback(
        async (input: RegisterInput) => {
            const { user: newUser } = await authApi.register(input);
            startSession(newUser);
        },
        [startSession]
    );

    const logout = useCallback(async () => {
        try {
            await authApi.logout();
        } catch {
            // Even if the server call fails, the user asked to leave: clear the local session.
        } finally {
            endSession();
        }
    }, [endSession]);

    const value = useMemo(
        () => ({ user, status, login, register, logout }),
        [user, status, login, register, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}