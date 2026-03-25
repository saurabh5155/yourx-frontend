"use client";
import { useState, useRef, KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";
import { clsx } from "clsx";

interface Props {
  onSend: (text: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
}

export function ChatInput({ onSend, onStop, disabled, isStreaming }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = value.trim().length > 0 && !disabled;

  const handleSend = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = `${Math.min(ta.scrollHeight, 220)}px`;
    }
  };

  return (
    <div
      className="px-4 pb-5 pt-3"
      style={{ borderTop: "1px solid var(--border)" }}
    >
      {/* Input container */}
      <div
        className="relative rounded-2xl transition-shadow duration-200"
        style={{
          background: "var(--input-bg)",
          border: "1.5px solid var(--input-border)",
          boxShadow: "var(--shadow-sm)",
        }}
        onFocus={() => {}}
      >
        <style>{`
          .chat-input-wrapper:focus-within {
            border-color: var(--accent) !important;
            box-shadow: 0 0 0 3px rgba(217,119,87,0.14) !important;
          }
        `}</style>

        <div
          className="chat-input-wrapper rounded-2xl"
          style={{
            background: "var(--input-bg)",
            border: "1.5px solid var(--input-border)",
            transition: "border-color 0.15s, box-shadow 0.15s",
          }}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder={disabled && !isStreaming ? "Connecting…" : "Message YOURX AI…"}
            disabled={disabled && !isStreaming}
            rows={1}
            className="w-full bg-transparent resize-none outline-none px-4 pt-3.5 pb-3 text-[14.5px] leading-relaxed max-h-[220px] overflow-y-auto"
            style={{
              color: "var(--text-primary)",
              caretColor: "var(--accent)",
              fontFamily: "inherit",
            }}
          />

          {/* Bottom bar: hint + button */}
          <div className="flex items-center justify-between px-3 pb-2.5">
            <p className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
              {isStreaming
                ? "Generating response…"
                : "Enter to send · Shift+Enter for new line"}
            </p>

            {isStreaming ? (
              /* Stop button */
              <button
                onClick={onStop}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all duration-150"
                style={{
                  background: "rgba(239,68,68,0.10)",
                  color: "#ef4444",
                  border: "1px solid rgba(239,68,68,0.20)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.16)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.10)";
                }}
              >
                <Square className="w-3 h-3" />
                Stop
              </button>
            ) : (
              /* Send button */
              <button
                onClick={handleSend}
                disabled={!canSend}
                className={clsx(
                  "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-150",
                  canSend
                    ? "opacity-100 scale-100"
                    : "opacity-35 cursor-not-allowed"
                )}
                style={
                  canSend
                    ? {
                        background: "var(--accent)",
                        color: "#fff",
                        boxShadow: "0 2px 8px rgba(217,119,87,0.30)",
                      }
                    : {
                        background: "var(--border-mid)",
                        color: "var(--text-muted)",
                      }
                }
              >
                <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fine print */}
      <p className="text-center text-[11px] mt-2" style={{ color: "var(--text-muted)" }}>
        YOURX AI can read &amp; write files, run commands, and search the web
      </p>
    </div>
  );
}
