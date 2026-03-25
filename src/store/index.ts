import { configureStore } from "@reduxjs/toolkit";
import agentReducer from "./agentSlice";
import connectorReducer from "./connectorSlice";
import authReducer from "./authSlice";
import permissionReducer from "./permissionSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    agent: agentReducer,
    connectors: connectorReducer,
    permissions: permissionReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
