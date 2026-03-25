"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { RootState, AppDispatch } from "@/store";
import {
  addMessage, appendStreamText, commitStreamMessage,
  setConnected, setSessionId, setSessionName,
  clearMessages, toggleVimMode, toggleFastMode,
  Message,
} from "@/store/agentSlice";
import { addPendingRequest } from "@/store/permissionSlice";
import { api } from "@/lib/api";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { PermissionDialog } from "./PermissionDialog";
import { SlashCommand } from "./SlashCommandPalette";
import { Sparkles, Zap, Code2, Globe } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/* ── Empty-state suggestions ─────────────────────────────── */
const SUGGESTIONS = [
  { icon: Code2,    text: "Explain this codebase and suggest improvements" },
  { icon: Zap,      text: "Write a REST API endpoint with error handling" },
  { icon: Globe,    text: "Search for the latest news on a topic" },
  { icon: Sparkles, text: "Refactor this function for better readability" },
];

/* ── All slash commands ───────────────────────────────────── */
const SLASH_COMMANDS: SlashCommand[] = [
  // Session
  { name: "clear",   aliases: ["reset", "new"],  description: "Clear conversation history and start fresh",              category: "Session" },
  { name: "rename",  args: "[name]",              description: "Rename the current session",                              category: "Session", requiresArgs: true },
  { name: "compact", args: "[instructions]",      description: "Summarize conversation to free up context",              category: "Session", requiresArgs: true },
  { name: "export",  args: "[filename]",          description: "Export conversation as a text file",                     category: "Session", requiresArgs: true },
  { name: "copy",    args: "[N]",                 description: "Copy the last (or Nth) assistant response to clipboard", category: "Session", requiresArgs: true },
  // Navigation
  { name: "settings",     aliases: ["config"],          description: "Open settings page",                     category: "Navigation" },
  { name: "permissions",  aliases: ["allowed-tools"],   description: "Open permissions settings",              category: "Navigation" },
  { name: "memory",                                     description: "Open session history",                   category: "Navigation" },
  { name: "connectors",                                 description: "Open connectors page (GitHub, Notion…)", category: "Navigation" },
  // UI
  { name: "theme",                                      description: "Toggle dark / light mode",               category: "UI" },
  { name: "color",   args: "[color]",                   description: "Set accent color (red/blue/green/purple/orange/pink/cyan/default)", category: "UI", requiresArgs: true },
  { name: "vim",                                        description: "Toggle Vim editing mode",                category: "UI" },
  { name: "fast",    aliases: ["fast-mode"],            description: "Toggle fast mode (highlighted send button)", category: "UI" },
  // Info
  { name: "status",                                     description: "Show connection status and model info",  category: "Info" },
  { name: "cost",                                       description: "Show estimated token usage for this session", category: "Info" },
  { name: "context",                                    description: "Show context window usage estimate",     category: "Info" },
  { name: "help",                                       description: "Show all available slash commands",      category: "Info" },
  { name: "doctor",                                     description: "Run backend health diagnostics",         category: "Info" },
  // Tools (sends as message to agent)
  { name: "diff",                                       description: "Show git diff of uncommitted changes",   category: "Tools" },
  { name: "init",                                       description: "Initialize project with a YOURX.md guide", category: "Tools" },
  { name: "security-review",                            description: "Analyze code for security vulnerabilities", category: "Tools" },
  { name: "pr-comments", args: "[PR-number]",           description: "Fetch comments from a GitHub pull request", category: "Tools", requiresArgs: true },
  { name: "tasks",                                      description: "List background tasks running in the agent", category: "Tools" },
  { name: "btw",     args: "<question>",                description: "Ask a quick side question",             category: "Tools", requiresArgs: true },
  // Account
  { name: "logout",  aliases: ["exit", "quit"],         description: "Sign out and return to login",          category: "Account" },
];

/* ── Color palette for /color command ────────────────────── */
const ACCENT_COLORS: Record<string, { light: string; dark: string }> = {
  default: { light: "#d97757", dark: "#d97757" },
  red:     { light: "#ef4444", dark: "#f87171" },
  blue:    { light: "#3b82f6", dark: "#60a5fa" },
  green:   { light: "#22c55e", dark: "#4ade80" },
  purple:  { light: "#a855f7", dark: "#c084fc" },
  orange:  { light: "#f97316", dark: "#fb923c" },
  pink:    { light: "#ec4899", dark: "#f472b6" },
  cyan:    { light: "#06b6d4", dark: "#22d3ee" },
  yellow:  { light: "#eab308", dark: "#facc15" },
};

export function ChatWindow() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { messages, isStreaming, streamingContent, sessionId, sessionName, tokenCount, vimMode, fastMode } =
    useSelector((s: RootState) => s.agent);
  const { pending: pendingPermissions } =
    useSelector((s: RootState) => s.permissions);
  const bottomRef    = useRef<HTMLDivElement>(null);
  const messagesRef  = useRef<HTMLDivElement>(null);
  const abortRef     = useRef<AbortController | null>(null);
  const [backendReachable, setBackendReachable] = useState<boolean | null>(null);

  // Backend health check
  useEffect(() => {
    api.health().then((data) => {
      setBackendReachable(data !== null);
      dispatch(setConnected(data !== null));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, pendingPermissions]);

  /* ── Core send message ──────────────────────────────────── */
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
                  toolCall: { name: data.tool_name as string, args: (data.tool_args ?? {}) as Record<string, unknown> },
                  timestamp: Date.now(),
                }));
                break;
              case "tool_result":
                dispatch(addMessage({
                  id: `${Date.now()}-tr`,
                  role: "tool_result",
                  content: (data.tool_result as string) ?? "",
                  toolCall: { name: data.tool_name as string, args: {}, result: data.tool_result as string },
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

  /* ── System message helper ──────────────────────────────── */
  const sysMsg = (content: string) => {
    dispatch(addMessage({
      id: `${Date.now()}-sys`,
      role: "system",
      content,
      timestamp: Date.now(),
    }));
  };

  /* ── Slash command handler ──────────────────────────────── */
  const handleCommand = useCallback(
    (name: string, args: string) => {
      switch (name) {

        /* ── Session ────────────────────────────────────────── */
        case "clear":
          dispatch(clearMessages());
          break;

        case "rename": {
          const newName = args.trim();
          if (!newName) { sysMsg("Usage: /rename <session name>"); break; }
          dispatch(setSessionName(newName));
          sysMsg(`Session renamed to "${newName}".`);
          break;
        }

        case "compact":
          sysMsg("Compacting conversation…");
          sendMessage(
            args.trim()
              ? `Please summarize this conversation so far, focusing on: ${args.trim()}. Be concise.`
              : "Please summarize this conversation so far into a brief, dense recap so we can continue efficiently."
          );
          break;

        case "export": {
          const filename = args.trim() || `yourx-session-${Date.now()}.txt`;
          const lines: string[] = [
            `YOURX AI Session Export`,
            `Session: ${sessionName || sessionId || "unnamed"}`,
            `Exported: ${new Date().toISOString()}`,
            "=".repeat(60),
            "",
          ];
          for (const m of messages) {
            const role = m.role === "user" ? "You" : m.role === "assistant" ? "YOURX AI" : m.role.toUpperCase();
            lines.push(`[${role}]`);
            lines.push(m.content);
            lines.push("");
          }
          const blob = new Blob([lines.join("\n")], { type: "text/plain" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename.endsWith(".txt") ? filename : `${filename}.txt`;
          a.click();
          URL.revokeObjectURL(url);
          sysMsg(`Conversation exported to ${a.download}.`);
          break;
        }

        case "copy": {
          const n = parseInt(args.trim()) || 1;
          const assistantMsgs = messages.filter((m) => m.role === "assistant");
          const target = assistantMsgs[assistantMsgs.length - n];
          if (!target) { sysMsg("No assistant response found to copy."); break; }
          navigator.clipboard.writeText(target.content).then(
            () => sysMsg("Response copied to clipboard."),
            () => sysMsg("Failed to copy — clipboard access denied."),
          );
          break;
        }

        /* ── Navigation ─────────────────────────────────────── */
        case "settings":
          router.push("/settings");
          break;

        case "permissions":
          router.push("/settings/permissions");
          break;

        case "memory":
          router.push("/memory");
          break;

        case "connectors":
          router.push("/connectors");
          break;

        /* ── UI ─────────────────────────────────────────────── */
        case "theme": {
          const html = document.documentElement;
          const isDark = html.classList.contains("dark");
          html.classList.toggle("dark", !isDark);
          sysMsg(`Switched to ${isDark ? "light" : "dark"} mode.`);
          break;
        }

        case "color": {
          const colorName = args.trim().toLowerCase() || "default";
          const palette = ACCENT_COLORS[colorName];
          if (!palette) {
            sysMsg(`Unknown color "${colorName}". Available: ${Object.keys(ACCENT_COLORS).join(", ")}`);
            break;
          }
          const isDark = document.documentElement.classList.contains("dark");
          const hex = isDark ? palette.dark : palette.light;
          document.documentElement.style.setProperty("--accent", hex);
          document.documentElement.style.setProperty("--text-accent", hex);
          document.documentElement.style.setProperty(
            "--accent-soft",
            `${hex}22`
          );
          sysMsg(`Accent color set to ${colorName}.`);
          break;
        }

        case "vim":
          dispatch(toggleVimMode());
          sysMsg(`Vim mode ${vimMode ? "disabled" : "enabled"}.`);
          break;

        case "fast":
          dispatch(toggleFastMode());
          sysMsg(`Fast mode ${fastMode ? "disabled" : "enabled"}.`);
          break;

        /* ── Info ───────────────────────────────────────────── */
        case "status": {
          const lines = [
            `**YOURX AI Status**`,
            ``,
            `- **Backend:** ${backendReachable ? "✅ Connected" : "❌ Unreachable"}`,
            `- **Session:** ${sessionName || sessionId || "No active session"}`,
            `- **Messages:** ${messages.filter((m) => m.role === "user" || m.role === "assistant").length}`,
            `- **Vim mode:** ${vimMode ? "On" : "Off"}`,
            `- **Fast mode:** ${fastMode ? "On" : "Off"}`,
          ];
          sysMsg(lines.join("\n"));
          break;
        }

        case "cost": {
          const approxTokens = tokenCount;
          const approxCost = (approxTokens / 1000 * 0.003).toFixed(4);
          sysMsg(
            `**Token Usage (estimate)**\n\n` +
            `- Tokens used: ~${approxTokens.toLocaleString()}\n` +
            `- Estimated cost: ~$${approxCost} (at $0.003/1K tokens)\n\n` +
            `*Note: This is a rough estimate based on character count.*`
          );
          break;
        }

        case "context": {
          const contextLimit = 200000; // Claude's context window
          const used = tokenCount;
          const pct = Math.min(100, Math.round((used / contextLimit) * 100));
          const bar = "█".repeat(Math.round(pct / 5)) + "░".repeat(20 - Math.round(pct / 5));
          sysMsg(
            `**Context Window Usage**\n\n` +
            `\`${bar}\` ${pct}%\n\n` +
            `- Used: ~${used.toLocaleString()} tokens\n` +
            `- Limit: ~${contextLimit.toLocaleString()} tokens\n` +
            `- Remaining: ~${(contextLimit - used).toLocaleString()} tokens\n\n` +
            `*Use /compact to free up context.*`
          );
          break;
        }

        case "help": {
          const grouped: Record<string, SlashCommand[]> = {};
          for (const cmd of SLASH_COMMANDS) {
            if (!grouped[cmd.category]) grouped[cmd.category] = [];
            grouped[cmd.category].push(cmd);
          }
          const lines = ["**Available Slash Commands**\n"];
          for (const [cat, cmds] of Object.entries(grouped)) {
            lines.push(`**${cat}**`);
            for (const cmd of cmds) {
              const aliasStr = cmd.aliases ? ` *(${cmd.aliases.map((a) => `/${a}`).join(", ")})*` : "";
              lines.push(`- \`/${cmd.name}${cmd.args ? " " + cmd.args : ""}\`${aliasStr} — ${cmd.description}`);
            }
            lines.push("");
          }
          sysMsg(lines.join("\n"));
          break;
        }

        case "doctor":
          api.health().then((data) => {
            if (data) {
              sysMsg(`**Doctor Report**\n\n✅ Backend is healthy.\n\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``);
            } else {
              sysMsg("❌ Backend is unreachable. Make sure the server is running on port 8000.");
            }
          });
          break;

        /* ── Tools (delegated to agent) ─────────────────────── */
        case "diff":
          sendMessage("Run `git diff` and show me the uncommitted changes in this repository.");
          break;

        case "init":
          sendMessage(
            "Initialize this project by creating a YOURX.md file. " +
            "Explore the codebase structure, understand what it does, and write a concise guide including: " +
            "project overview, key files, tech stack, and how to run it."
          );
          break;

        case "security-review":
          sendMessage(
            "Perform a security review of the current codebase. " +
            "Look for common vulnerabilities: SQL injection, XSS, authentication issues, " +
            "exposed secrets, insecure dependencies, and other OWASP Top 10 issues. " +
            "Report findings with severity levels."
          );
          break;

        case "pr-comments": {
          const pr = args.trim();
          if (!pr) { sysMsg("Usage: /pr-comments <PR-number>"); break; }
          sendMessage(`Fetch and display comments from GitHub pull request #${pr}.`);
          break;
        }

        case "tasks":
          sendMessage("List all background processes and tasks currently running in the terminal.");
          break;

        case "btw": {
          const question = args.trim();
          if (!question) { sysMsg("Usage: /btw <question>"); break; }
          sendMessage(question);
          break;
        }

        /* ── Account ────────────────────────────────────────── */
        case "logout":
          api.logout().catch(() => {});
          localStorage.removeItem("yourx_auth_token");
          router.push("/login");
          break;

        default:
          sysMsg(`Unknown command: /${name}. Type /help to see all commands.`);
      }
    },
    [dispatch, router, messages, sessionId, sessionName, tokenCount, vimMode, fastMode, backendReachable, sendMessage],
  );

  const handleStop = () => { abortRef.current?.abort(); };

  const statusDot =
    backendReachable === null ? "bg-yellow-400 animate-pulse" :
    backendReachable          ? "bg-green-400" : "bg-red-400";
  const statusText =
    backendReachable === null ? "Connecting…" :
    backendReachable
      ? isStreaming ? "Generating…" : "Ready"
      : "Backend unreachable";

  const isEmpty = messages.length === 0 && !streamingContent;

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--bg)" }}>

      {/* ── Header ──────────────────────────────────────────── */}
      <header
        className="flex items-center justify-between px-6 py-4 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-3">
          <h1 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>
            YOURX AI
            {sessionName && (
              <span className="ml-2 text-[13px] font-normal" style={{ color: "var(--text-muted)" }}>
                — {sessionName}
              </span>
            )}
          </h1>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
            <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>{statusText}</span>
          </div>
          {fastMode && (
            <span
              className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
              style={{ background: "rgba(250,204,21,0.15)", color: "#ca8a04" }}
            >
              <Zap className="w-2.5 h-2.5" />
              FAST
            </span>
          )}
        </div>

        {messages.length > 0 && (
          <span className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
            {messages.filter((m) => m.role === "user" || m.role === "assistant").length} messages
          </span>
        )}
      </header>

      {/* ── Messages ────────────────────────────────────────── */}
      <div ref={messagesRef} className="flex-1 overflow-y-auto" style={{ scrollBehavior: "smooth" }}>
        <div className="max-w-[760px] mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-5">

          {/* Empty state */}
          {isEmpty && (
            <div className="pt-16 pb-8 animate-fade-up">
              <div className="text-center mb-10">
                <div
                  className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                  style={{ background: "var(--accent)", boxShadow: "0 4px 16px rgba(217,119,87,0.35)" }}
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
                  YOURX AI can read &amp; write files, run commands, search the web, and more.{" "}
                  <span style={{ color: "var(--accent)" }}>Type / for commands.</span>
                </p>
              </div>

              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-3">
                {SUGGESTIONS.map(({ icon: Icon, text }) => (
                  <button
                    key={text}
                    onClick={() => sendMessage(text)}
                    className="flex items-start gap-3 p-4 rounded-2xl text-left transition-all duration-150"
                    style={{ background: "var(--bg-surface)", border: "1px solid var(--border)" }}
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

          {/* Permission dialogs */}
          {pendingPermissions.map((req) => (
            <PermissionDialog key={req.requestId} request={req} />
          ))}

          {/* Streaming preview */}
          {streamingContent && (
            <div className="animate-fade-up flex gap-3">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[11px] font-bold text-white"
                style={{ background: "var(--accent)", boxShadow: "0 2px 6px rgba(217,119,87,0.30)" }}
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
                <div className="prose-message break-words cursor-blink" style={{ color: "var(--text-primary)" }}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingContent}</ReactMarkdown>
                </div>
              </div>
            </div>
          )}

          {/* Thinking indicator */}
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

      {/* ── Input ───────────────────────────────────────────── */}
      <div className="flex-shrink-0 max-w-[760px] w-full mx-auto px-0 sm:px-0">
        <ChatInput
          onSend={sendMessage}
          onCommand={handleCommand}
          onStop={handleStop}
          disabled={backendReachable === false}
          isStreaming={isStreaming}
          vimMode={vimMode}
          fastMode={fastMode}
          commands={SLASH_COMMANDS}
        />
      </div>
    </div>
  );
}
