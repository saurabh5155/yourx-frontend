import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type MessageRole = "user" | "assistant" | "tool_call" | "tool_result" | "error" | "system";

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
  sessionName: string;
  messages: Message[];
  isStreaming: boolean;
  streamingContent: string;
  connected: boolean;
  tokenCount: number;
  vimMode: boolean;
  fastMode: boolean;
}

const initialState: AgentState = {
  sessionId: "",
  sessionName: "",
  messages: [],
  isStreaming: false,
  streamingContent: "",
  connected: false,
  tokenCount: 0,
  vimMode: false,
  fastMode: false,
};

const agentSlice = createSlice({
  name: "agent",
  initialState,
  reducers: {
    setSessionId(state, action: PayloadAction<string>) {
      state.sessionId = action.payload;
    },
    setSessionName(state, action: PayloadAction<string>) {
      state.sessionName = action.payload;
    },
    addMessage(state, action: PayloadAction<Message>) {
      state.messages.push(action.payload);
      // Rough token estimate: ~1 token per 4 chars
      state.tokenCount += Math.ceil(action.payload.content.length / 4);
    },
    appendStreamText(state, action: PayloadAction<string>) {
      state.streamingContent += action.payload;
      state.isStreaming = true;
      state.tokenCount += Math.ceil(action.payload.length / 4);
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
      state.sessionId = "";
      state.sessionName = "";
      state.tokenCount = 0;
    },
    toggleVimMode(state) {
      state.vimMode = !state.vimMode;
    },
    toggleFastMode(state) {
      state.fastMode = !state.fastMode;
    },
  },
});

export const {
  setSessionId,
  setSessionName,
  addMessage,
  appendStreamText,
  commitStreamMessage,
  setConnected,
  clearMessages,
  toggleVimMode,
  toggleFastMode,
} = agentSlice.actions;

export default agentSlice.reducer;
