import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface PendingPermission {
  requestId: string;
  toolName: string;
  toolArgs: Record<string, unknown>;
  /** ISO timestamp when this request arrived */
  arrivedAt: number;
}

interface PermissionState {
  pending: PendingPermission[];
}

const initialState: PermissionState = {
  pending: [],
};

const permissionSlice = createSlice({
  name: "permissions",
  initialState,
  reducers: {
    addPendingRequest(state, action: PayloadAction<PendingPermission>) {
      // Avoid duplicates
      if (!state.pending.find((p) => p.requestId === action.payload.requestId)) {
        state.pending.push(action.payload);
      }
    },
    removePendingRequest(state, action: PayloadAction<string>) {
      state.pending = state.pending.filter((p) => p.requestId !== action.payload);
    },
    clearAllPending(state) {
      state.pending = [];
    },
  },
});

export const { addPendingRequest, removePendingRequest, clearAllPending } =
  permissionSlice.actions;

export default permissionSlice.reducer;
