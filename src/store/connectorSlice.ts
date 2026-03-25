import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface Connector {
  name: string;
  enabled: boolean;
  configured: boolean;
}

interface ConnectorState {
  connectors: Connector[];
  loading: boolean;
}

const initialState: ConnectorState = {
  connectors: [],
  loading: false,
};

const connectorSlice = createSlice({
  name: "connectors",
  initialState,
  reducers: {
    setConnectors(state, action: PayloadAction<Connector[]>) {
      state.connectors = action.payload;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
  },
});

export const { setConnectors, setLoading } = connectorSlice.actions;
export default connectorSlice.reducer;
