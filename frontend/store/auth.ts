"use client";

import { create } from "zustand";

import { api } from "@/lib/api";
import { clearTokens, setTokens } from "@/lib/auth";
import type { TokenPair, User } from "@/types";

interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirm_password: string;
  role: string;
  stall_number?: string;
  market_id?: number;
}

interface OAuthProfile {
  role?: string;
  phone?: string;
  stall_number?: string;
  market_id?: number;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<User>;
  loginWithOAuth: (
    provider: "google" | "github",
    code: string,
    state: string,
    profile?: OAuthProfile,
  ) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  fetchMe: () => Promise<User | null>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    const tokens = await api.post<TokenPair>("/auth/login", { email, password }, { auth: false });
    setTokens(tokens);
    const user = await api.get<User>("/auth/me");
    set({ user, initialized: true });
    return user;
  },

  loginWithOAuth: async (provider, code, state, profile) => {
    const tokens = await api.post<TokenPair>(
      `/auth/oauth/${provider}/callback`,
      { code, state, ...profile },
      { auth: false },
    );
    setTokens(tokens);
    const user = await api.get<User>("/auth/me");
    set({ user, initialized: true });
    return user;
  },

  register: async (payload) => {
    const user = await api.post<User>("/auth/register", payload, { auth: false });
    return user;
  },

  logout: () => {
    clearTokens();
    set({ user: null });
  },

  fetchMe: async () => {
    set({ loading: true });
    try {
      const user = await api.get<User>("/auth/me");
      set({ user, initialized: true, loading: false });
      return user;
    } catch {
      set({ user: null, initialized: true, loading: false });
      return null;
    }
  },
}));
