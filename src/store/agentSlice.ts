import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type MessageRole = "user" | "assistant" | "tool_call" | "tool_result" | "error";

export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
  result?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  toolCall?: ToolCall;
  timestamp: number;
}

interface AgentState {
  sessionId: string;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  connected: boolean;
}

const initialState: AgentState = {
  sessionId: "",
  messages: [],
  isStreaming: false,
  streamingContent: "",
  connected: false,
};

const agentSlice = createSlice({
  name: "agent",
  initialState,
  reducers: {
    setSessionId(state, action: PayloadAction<string>) {
      state.sessionId = action.payload;
    },
    addMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
    },
    appendStreamText(state, action: PayloadAction<string>) {
      state.streamingContent += action.payload;
      state.isStreaming = true;
    },
    commitStreamMessage(state) {
      if (state.streamingContent) {
        state.messages.push({
          id: Date.now().toString(),
          role: "assistant",
          content: state.streamingContent,
          timestamp: Date.now(),
        });
        state.streamingContent = "";
      }
      state.isStreaming = false;
    },
    setConnected(state, action: PayloadAction<boolean>) {
      state.connected = action.payload;
    },
    clearMessages(state) {
      state.messages = [];
      state.streamingContent = "";
      state.isStreaming = false;
    },
  },
});

export const {
  setSessionId,
  addMessage,
  appendStreamText,
  commitStreamMessage,
  setConnected,
  clearMessages,
} = agentSlice.actions;

export default agentSlice.reducer;
