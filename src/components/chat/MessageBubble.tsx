"use client";
import { Message } from "@/store/agentSlice";
import { clsx } from "clsx";
import { Terminal, Wrench, AlertCircle, ChevronDown, ChevronUp, Copy, Check, Info } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all duration-150"
      style={{
        background: copied ? "rgba(22,163,74,0.12)" : "rgba(255,255,255,0.06)",
        color: copied ? "#16a34a" : "var(--text-muted)",
        border: "1px solid var(--code-border)",
      }}
      title="Copy code"
    >
      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

interface Props {
  message: Message;
}

/** Render text content with proper markdown rendering */
function MessageContent({ content }: { content: string }) {
  return (
    <div className="prose-message break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
          h1: ({ children }) => <h1 className="text-lg font-bold mb-2 mt-3 first:mt-0">{children}</h1>,
          h2: ({ children }) => <h2 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="text-sm font-bold mb-1.5 mt-2 first:mt-0">{children}</h3>,
          ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-0.5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-0.5">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          code: ({ inline, children, ...props }: any) =>
            inline ? (
              <code
                className="px-1.5 py-0.5 rounded text-[12px] font-mono"
                style={{ background: "var(--code-bg)", color: "var(--text-accent)", border: "1px solid var(--code-border)" }}
                {...props}
              >
                {children}
              </code>
            ) : (
              <code {...props}>{children}</code>
            ),
          pre: ({ children, ...props }) => {
            const codeText =
              typeof (children as any)?.props?.children === "string"
                ? (children as any).props.children
                : "";
            return (
              <div
                className="rounded-xl overflow-hidden mb-2"
                style={{ background: "var(--code-bg)", border: "1px solid var(--code-border)" }}
              >
                <div
                  className="flex items-center justify-between px-3.5 py-2"
                  style={{ borderBottom: "1px solid var(--code-border)", background: "rgba(0,0,0,0.04)" }}
                >
                  <span className="text-[11px] font-mono" style={{ color: "var(--text-muted)" }}>code</span>
                  <CopyButton text={codeText} />
                </div>
                <pre
                  className="px-3.5 py-2.5 overflow-x-auto text-[12.5px] font-mono leading-relaxed m-0"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {children}
                </pre>
              </div>
            );
          },
          blockquote: ({ children }) => (
            <blockquote
              className="pl-3 my-2 italic"
              style={{ borderLeft: "3px solid var(--accent)", color: "var(--text-secondary)" }}
            >
              {children}
            </blockquote>
          ),
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          hr: () => <hr className="my-3" style={{ borderColor: "var(--border)" }} />,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }} className="underline underline-offset-2">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto mb-2">
              <table className="text-[13px] w-full border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="px-3 py-1.5 text-left font-semibold text-[12px]" style={{ borderBottom: "2px solid var(--border)", color: "var(--text-secondary)" }}>
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-1.5" style={{ borderBottom: "1px solid var(--border)" }}>
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function MessageBubble({ message }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isUser       = message.role === "user";
  const isToolCall   = message.role === "tool_call";
  const isToolResult = message.role === "tool_result";
  const isError      = message.role === "error";
  const isSystem     = message.role === "system";

  /* ── System / command response row ─────────────────────── */
  if (isSystem) {
    return (
      <div
        className="animate-fade-up flex items-start gap-2.5 px-3.5 py-3 rounded-xl"
        style={{
          background: "var(--accent-soft)",
          border: "1px solid rgba(217,119,87,0.20)",
        }}
      >
        <Info className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "var(--accent)" }} />
        <div className="flex-1 text-[13px]" style={{ color: "var(--text-primary)" }}>
          <MessageContent content={message.content} />
        </div>
      </div>
    );
  }

  /* ── Tool call row ─────────────────────────────────────── */
  if (isToolCall) {
    const args = message.toolCall?.args ?? {};
    const hasArgs = Object.keys(args).length > 0;
    return (
      <div className="animate-fade-up flex items-start gap-2.5 py-1">
        <div
          className="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(234,179,8,0.12)", color: "#ca8a04" }}
        >
          <Wrench className="w-3 h-3" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            Using{" "}
            <code
              className="px-1.5 py-0.5 rounded text-[12px] font-mono font-semibold"
              style={{ background: "rgba(234,179,8,0.10)", color: "#ca8a04" }}
            >
              {message.toolCall?.name}
            </code>
          </span>
          {hasArgs && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="ml-2 text-[11px] inline-flex items-center gap-0.5 transition-colors"
              style={{ color: "var(--text-muted)" }}
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {expanded ? "hide" : "args"}
            </button>
          )}
          {expanded && hasArgs && (
            <pre
              className="mt-1.5 text-[11.5px] font-mono rounded-lg px-3 py-2 overflow-x-auto"
              style={{
                background: "var(--code-bg)",
                border: "1px solid var(--code-border)",
                color: "var(--text-secondary)",
              }}
            >
              {JSON.stringify(args, null, 2)}
            </pre>
          )}
        </div>
      </div>
    );
  }

  /* ── Tool result row ───────────────────────────────────── */
  if (isToolResult) {
    const preview = message.content.slice(0, 240);
    const long = message.content.length > 240;
    return (
      <div className="animate-fade-up flex items-start gap-2.5 py-0.5">
        <div
          className="mt-0.5 w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(100,116,139,0.10)", color: "var(--text-muted)" }}
        >
          <Terminal className="w-3 h-3" />
        </div>
        <div
          className="flex-1 text-[12.5px] font-mono leading-relaxed"
          style={{ color: "var(--text-muted)" }}
        >
          {expanded ? message.content : preview}
          {long && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="ml-2 font-sans text-[11px] transition-colors"
              style={{ color: "var(--text-accent)" }}
            >
              {expanded ? "show less" : `+${message.content.length - 240} more`}
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ── Error row ─────────────────────────────────────────── */
  if (isError) {
    return (
      <div
        className="animate-fade-up flex items-start gap-2.5 px-3.5 py-3 rounded-xl"
        style={{
          background: "rgba(239,68,68,0.07)",
          border: "1px solid rgba(239,68,68,0.18)",
        }}
      >
        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
        <p className="text-[13.5px] text-red-500">{message.content}</p>
      </div>
    );
  }

  /* ── User / Assistant message ──────────────────────────── */
  return (
    <div
      className={clsx(
        "animate-fade-up flex gap-3 w-full",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      {!isUser && (
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[11px] font-bold text-white"
          style={{ background: "var(--accent)", boxShadow: "0 2px 6px rgba(217,119,87,0.30)" }}
        >
          YX
        </div>
      )}

      {/* Bubble */}
      <div
        className={clsx(
          "relative max-w-[88%] sm:max-w-[82%] rounded-2xl px-3 sm:px-4 py-3",
          isUser ? "rounded-tr-md" : "rounded-tl-md"
        )}
        style={
          isUser
            ? {
                background: "var(--msg-user-bg)",
                border: "1px solid var(--border)",
              }
            : {
                background: "var(--msg-ai-bg)",
                color: "var(--text-primary)",
              }
        }
      >
        {!isUser && (
          <p
            className="text-[11.5px] font-semibold mb-1.5 uppercase tracking-wider"
            style={{ color: "var(--text-accent)" }}
          >
            YOURX AI
          </p>
        )}
        <MessageContent content={message.content} />

        {/* Timestamp */}
        <p
          className={clsx(
            "text-[10.5px] mt-1.5",
            isUser ? "text-right" : "text-left"
          )}
          style={{ color: "var(--text-muted)" }}
        >
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>

      {/* User avatar */}
      {isUser && (
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[11px] font-semibold"
          style={{
            background: "var(--bg-surface)",
            border: "1.5px solid var(--border-mid)",
            color: "var(--text-secondary)",
          }}
        >
          U
        </div>
      )}
    </div>
  );
}
