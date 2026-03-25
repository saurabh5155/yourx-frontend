import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface AuthUser {
  userId: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  /** "idle" | "sending_otp" | "verifying" */
  step: "idle" | "sending_otp" | "verifying";
  error: string | null;
}

const TOKEN_KEY = "yourx_auth_token";
const USER_KEY = "yourx_auth_user";

function loadFromStorage(): Pick<AuthState, "user" | "token" | "isAuthenticated"> {
  if (typeof window === "undefined") {
    return { user: null, token: null, isAuthenticated: false };
  }
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const userRaw = localStorage.getItem(USER_KEY);
    if (token && userRaw) {
      return { token, user: JSON.parse(userRaw), isAuthenticated: true };
    }
  } catch {}
  return { user: null, token: null, isAuthenticated: false };
}

const persisted = loadFromStorage();

const initialState: AuthState = {
  ...persisted,
  step: "idle",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setStep(state, action: PayloadAction<AuthState["step"]>) {
      state.step = action.payload;
      state.error = null;
    },
    setError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.step = "idle";
    },
    loginSuccess(state, action: PayloadAction<{ token: string; user: AuthUser }>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.step = "idle";
      state.error = null;
      // Persist to localStorage + cookie (cookie is read by Next.js middleware)
      if (typeof window !== "undefined") {
        localStorage.setItem(TOKEN_KEY, action.payload.token);
        localStorage.setItem(USER_KEY, JSON.stringify(action.payload.user));
        document.cookie = `yourx_auth_token=${action.payload.token}; path=/; SameSite=Lax`;
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.step = "idle";
      state.error = null;
      if (typeof window !== "undefined") {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        document.cookie = "yourx_auth_token=; path=/; max-age=0";
      }
    },
  },
});

export const { setStep, setError, loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
