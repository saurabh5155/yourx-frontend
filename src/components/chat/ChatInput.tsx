"use client";
import { useState, useRef, KeyboardEvent, useEffect } from "react";
import { ArrowUp, Square, Zap } from "lucide-react";
import { clsx } from "clsx";
import { SlashCommandPalette, SlashCommand } from "./SlashCommandPalette";

interface Props {
  onSend: (text: string) => void;
  onCommand?: (name: string, args: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
  vimMode?: boolean;
  fastMode?: boolean;
  commands?: SlashCommand[];
}

export function ChatInput({
  onSend,
  onCommand,
  onStop,
  disabled,
  isStreaming,
  vimMode = false,
  fastMode = false,
  commands = [],
}: Props) {
  const [value, setValue] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // vim normal mode
  const [vimNormal, setVimNormal] = useState(false);

  const isSlashMode = value.startsWith("/");
  const slashQuery = isSlashMode ? value.slice(1) : "";

  // Show palette when user types "/"
  useEffect(() => {
    if (isSlashMode && commands.length > 0) {
      setPaletteOpen(true);
      setPaletteIndex(0);
    } else {
      setPaletteOpen(false);
    }
  }, [value, isSlashMode, commands.length]);

  const filteredCommands = commands.filter((cmd) => {
    if (!slashQuery) return true;
    const q = slashQuery.toLowerCase();
    return (
      cmd.name.startsWith(q) ||
      (cmd.aliases ?? []).some((a) => a.startsWith(q))
    );
  });

  const canSend = value.trim().length > 0 && !disabled;

  const handleSend = () => {
    const text = value.trim();
    if (!text || disabled) return;

    // Intercept slash commands
    if (text.startsWith("/")) {
      const [rawName, ...argParts] = text.slice(1).split(" ");
      const cmdName = rawName.toLowerCase();
      const cmdArgs = argParts.join(" ");

      // Check if it's a known command
      const matched = commands.find(
        (c) => c.name === cmdName || (c.aliases ?? []).includes(cmdName)
      );
      if (matched) {
        onCommand?.(matched.name, cmdArgs);
        setValue("");
        if (textareaRef.current) textareaRef.current.style.height = "auto";
        return;
      }
    }

    onSend(text);
    setValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleSelectCommand = (cmd: SlashCommand) => {
    if (cmd.requiresArgs) {
      // Put command in input so user can type args
      setValue(`/${cmd.name} `);
      setPaletteOpen(false);
      textareaRef.current?.focus();
    } else {
      // Execute immediately
      onCommand?.(cmd.name, "");
      setValue("");
      setPaletteOpen(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Vim escape to normal mode
    if (vimMode && e.key === "Escape") {
      setVimNormal(true);
      e.preventDefault();
      return;
    }
    if (vimMode && vimNormal) {
      // Basic vim normal-mode keys
      if (e.key === "i" || e.key === "a") {
        setVimNormal(false);
        return;
      }
      e.preventDefault();
      return;
    }

    // Palette navigation
    if (paletteOpen && filteredCommands.length > 0) {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setPaletteIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setPaletteIndex((i) => Math.min(filteredCommands.length - 1, i + 1));
        return;
      }
      if (e.key === "Tab" || (e.key === "Enter" && paletteOpen)) {
        e.preventDefault();
        const cmd = filteredCommands[paletteIndex];
        if (cmd) handleSelectCommand(cmd);
        return;
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        return;
      }
    }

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
    <div className="px-4 pb-5 pt-3" style={{ borderTop: "1px solid var(--border)" }}>

      {/* Palette sits above the input */}
      <div className="relative">
        {paletteOpen && (
          <SlashCommandPalette
            query={slashQuery}
            commands={commands}
            selectedIndex={paletteIndex}
            onSelect={handleSelectCommand}
          />
        )}

        {/* Input container */}
        <div
          className="chat-input-wrapper relative rounded-2xl transition-shadow duration-200"
          style={{
            background: "var(--input-bg)",
            border: `1.5px solid ${vimNormal ? "var(--accent)" : "var(--input-border)"}`,
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <style>{`
            .chat-input-wrapper:focus-within {
              border-color: var(--accent) !important;
              box-shadow: 0 0 0 3px rgba(217,119,87,0.14) !important;
            }
          `}</style>

          {/* Vim / Fast mode badges */}
          {(vimMode || fastMode) && (
            <div className="flex gap-1.5 px-4 pt-2.5">
              {vimMode && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider"
                  style={{
                    background: vimNormal ? "var(--accent)" : "var(--accent-soft)",
                    color: vimNormal ? "#fff" : "var(--accent)",
                  }}
                >
                  {vimNormal ? "NORMAL" : "INSERT"}
                </span>
              )}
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
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (vimNormal) setVimNormal(false);
            }}
            onKeyDown={handleKeyDown}
            onInput={handleInput}
            placeholder={
              disabled && !isStreaming
                ? "Connecting…"
                : isSlashMode
                ? "Type a command… (↑↓ to navigate, Enter to select)"
                : "Message YOURX AI… (type / for commands)"
            }
            disabled={disabled && !isStreaming}
            rows={1}
            className="w-full bg-transparent resize-none outline-none px-4 pt-3.5 pb-3 text-[14.5px] leading-relaxed max-h-[220px] overflow-y-auto"
            style={{
              color: "var(--text-primary)",
              caretColor: "var(--accent)",
              fontFamily: vimMode ? '"JetBrains Mono", "Fira Code", monospace' : "inherit",
              cursor: vimNormal ? "default" : "text",
            }}
          />

          {/* Bottom bar */}
          <div className="flex items-center justify-between px-3 pb-2.5">
            <p className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
              {isStreaming
                ? "Generating response…"
                : isSlashMode
                ? "/ commands active"
                : "Enter to send · Shift+Enter for new line · / for commands"}
            </p>

            {isStreaming ? (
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
              <button
                onClick={handleSend}
                disabled={!canSend}
                className={clsx(
                  "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-150",
                  canSend ? "opacity-100 scale-100" : "opacity-35 cursor-not-allowed"
                )}
                style={
                  canSend
                    ? {
                        background: fastMode ? "#ca8a04" : "var(--accent)",
                        color: "#fff",
                        boxShadow: fastMode
                          ? "0 2px 8px rgba(202,138,4,0.30)"
                          : "0 2px 8px rgba(217,119,87,0.30)",
                      }
                    : { background: "var(--border-mid)", color: "var(--text-muted)" }
                }
              >
                {fastMode ? <Zap className="w-4 h-4" strokeWidth={2.5} /> : <ArrowUp className="w-4 h-4" strokeWidth={2.5} />}
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] mt-2" style={{ color: "var(--text-muted)" }}>
        YOURX AI can read &amp; write files, run commands, and search the web
      </p>
    </div>
  );
}
