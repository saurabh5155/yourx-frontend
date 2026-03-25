"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import {
  addMessage, appendStreamText, commitStreamMessage,
  setConnected, setSessionId,
} from "@/store/agentSlice";
import { addPendingRequest } from "@/store/permissionSlice";
import { api } from "@/lib/api";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { PermissionDialog } from "./PermissionDialog";
import { Sparkles, Zap, Code2, Globe } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/* ── Empty-state suggestions ─────────────────────────────── */
const SUGGESTIONS = [
  { icon: Code2,   text: "Explain this codebase and suggest improvements" },
  { icon: Zap,     text: "Write a REST API endpoint with error handling" },
  { icon: Globe,   text: "Search for the latest news on a topic" },
  { icon: Sparkles, text: "Refactor this function for better readability" },
];

export function ChatWindow() {
  const dispatch = useDispatch<AppDispatch>();
  const { messages, isStreaming, streamingContent, sessionId } =
    useSelector((s: RootState) => s.agent);
  const { pending: pendingPermissions } =
    useSelector((s: RootState) => s.permissions);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const abortRef    = useRef<AbortController | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const [backendReachable, setBackendReachable] = useState<boolean | null>(null);

  // Backend health check
  useEffect(() => {
    api.health().then((data) => {
      setBackendReachable(data !== null);
      dispatch(setConnected(data !== null));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, pendingPermissions]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      dispatch(addMessage({
        id: Date.now().toString(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      }));

      const abort = new AbortController();
      abortRef.current = abort;

      try {
        await api.streamChat(
          text,
          sessionId,
          (data) => {
            const sid = data.session_id as string | undefined;
            if (sid && !sessionId) dispatch(setSessionId(sid));

            switch (data.type) {
              case "text":
                dispatch(appendStreamText((data.content as string) ?? ""));
                break;
              case "tool_call":
                dispatch(addMessage({
                  id: `${Date.now()}-tc`,
                  role: "tool_call",
                  content: `Using tool: ${data.tool_name}`,
                  toolCall: {
                    name: data.tool_name as string,
                    args: (data.tool_args ?? {}) as Record<string, unknown>,
                  },
                  timestamp: Date.now(),
                }));
                break;
              case "tool_result":
                dispatch(addMessage({
                  id: `${Date.now()}-tr`,
                  role: "tool_result",
                  content: (data.tool_result as string) ?? "",
                  toolCall: {
                    name: data.tool_name as string,
                    args: {},
                    result: data.tool_result as string,
                  },
                  timestamp: Date.now(),
                }));
                break;
              case "permission_request":
                dispatch(commitStreamMessage());
                dispatch(addPendingRequest({
                  requestId: data.request_id as string,
                  toolName:  data.tool_name as string,
                  toolArgs:  (data.tool_args ?? {}) as Record<string, unknown>,
                  arrivedAt: Date.now(),
                }));
                break;
              case "permission_denied":
                dispatch(addMessage({
                  id: `${Date.now()}-pd`,
                  role: "tool_result",
                  content: (data.content as string) ?? "Permission denied.",
                  toolCall: { name: data.tool_name as string, args: {} },
                  timestamp: Date.now(),
                }));
                break;
              case "done":
                dispatch(commitStreamMessage());
                break;
              case "error":
                dispatch(addMessage({
                  id: `${Date.now()}-err`,
                  role: "error",
                  content: (data.content as string) ?? "An error occurred.",
                  timestamp: Date.now(),
                }));
                dispatch(commitStreamMessage());
                break;
            }
          },
          abort.signal,
        );
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        dispatch(addMessage({
          id: `${Date.now()}-err`,
          role: "error",
          content: err?.message ?? "Connection error.",
          timestamp: Date.now(),
        }));
        dispatch(commitStreamMessage());
      }
    },
    [dispatch, sessionId, isStreaming],
  );

  const handleStop = () => {
    abortRef.current?.abort();
  };

  /* Status dot */
  const statusDot =
    backendReachable === null ? "bg-yellow-400 animate-pulse" :
    backendReachable          ? "bg-green-400" :
                                "bg-red-400";
  const statusText =
    backendReachable === null ? "Connecting…" :
    backendReachable
      ? isStreaming ? "Generating…" : "Ready"
      : "Backend unreachable";

  const isEmpty = messages.length === 0 && !streamingContent;

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: "var(--bg)" }}
    >
      {/* ── Header ──────────────────────────────────────── */}
      <header
        className="flex items-center justify-between px-6 py-4 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-3">
          <h1
            className="text-[15px] font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            YOURX AI
          </h1>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
            <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              {statusText}
            </span>
          </div>
        </div>

        {messages.length > 0 && (
          <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
            {messages.filter(m => m.role === "user" || m.role === "assistant").length} messages
          </span>
        )}
      </header>

      {/* ── Messages ────────────────────────────────────── */}
      <div
        ref={messagesRef}
        className="flex-1 overflow-y-auto"
        style={{ scrollBehavior: "smooth" }}
      >
        <div className="max-w-[760px] mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-5">

          {/* Empty state */}
          {isEmpty && (
            <div className="pt-16 pb-8 animate-fade-up">
              <div className="text-center mb-10">
                <div
                  className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                  style={{
                    background: "var(--accent)",
                    boxShadow: "0 4px 16px rgba(217,119,87,0.35)",
                  }}
                >
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h2
                  className="text-[22px] font-bold mb-2 tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  How can I help you today?
                </h2>
                <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                  YOURX AI can read &amp; write files, run commands, search the web, and more.
                </p>
              </div>

              {/* Suggestion chips */}
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-3">
                {SUGGESTIONS.map(({ icon: Icon, text }) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    className="flex items-start gap-3 p-4 rounded-2xl text-left transition-all duration-150 group"
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border)",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)";
                      (e.currentTarget as HTMLElement).style.background = "var(--bg-active)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                      (e.currentTarget as HTMLElement).style.background = "var(--bg-surface)";
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[13px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                      {text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message list */}
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}

          {/* Permission dialogs (inline) */}
          {pendingPermissions.map((req) => (
            <PermissionDialog key={req.requestId} request={req} />
          ))}

          {/* Streaming preview */}
          {streamingContent && (
            <div className="animate-fade-up flex gap-3">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[11px] font-bold text-white"
                style={{
                  background: "var(--accent)",
                  boxShadow: "0 2px 6px rgba(217,119,87,0.30)",
                }}
              >
                YX
              </div>
              <div className="flex-1">
                <p
                  className="text-[11.5px] font-semibold mb-1.5 uppercase tracking-wider"
                  style={{ color: "var(--text-accent)" }}
                >
                  YOURX AI
                </p>
                <div
                  className="prose-message break-words cursor-blink"
                  style={{ color: "var(--text-primary)" }}
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {streamingContent}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {/* Thinking indicator (stream started but no content yet) */}
          {isStreaming && !streamingContent && pendingPermissions.length === 0 && (
            <div className="animate-fade-up flex gap-3 items-center">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                YX
              </div>
              <div className="flex gap-1 pt-1">
                <span className="thinking-dot" />
                <span className="thinking-dot" />
                <span className="thinking-dot" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input ───────────────────────────────────────── */}
      <div className="flex-shrink-0 max-w-[760px] w-full mx-auto px-0 sm:px-0">
        <ChatInput
          onSend={sendMessage}
          onStop={handleStop}
          disabled={backendReachable === false}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
