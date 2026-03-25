"use client";
import { useEffect, useRef } from "react";

export interface SlashCommand {
  name: string;
  aliases?: string[];
  description: string;
  args?: string;           // e.g. "[name]" or "<text>"
  category: string;
  requiresArgs?: boolean;  // show in input for user to complete before submitting
}

interface Props {
  query: string;           // text after "/"
  commands: SlashCommand[];
  selectedIndex: number;
  onSelect: (cmd: SlashCommand) => void;
}

const CATEGORY_ORDER = [
  "Session",
  "Navigation",
  "UI",
  "Tools",
  "Info",
  "Account",
];

export function SlashCommandPalette({ query, commands, selectedIndex, onSelect }: Props) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  // Filter by query
  const filtered = commands.filter((cmd) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      cmd.name.startsWith(q) ||
      (cmd.aliases ?? []).some((a) => a.startsWith(q))
    );
  });

  if (filtered.length === 0) return null;

  // Group by category
  const grouped: Record<string, SlashCommand[]> = {};
  for (const cmd of filtered) {
    if (!grouped[cmd.category]) grouped[cmd.category] = [];
    grouped[cmd.category].push(cmd);
  }

  const orderedCategories = [
    ...CATEGORY_ORDER.filter((c) => grouped[c]),
    ...Object.keys(grouped).filter((c) => !CATEGORY_ORDER.includes(c)),
  ];

  // Flat index for selectedIndex tracking
  let flatIdx = 0;

  return (
    <div
      className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl overflow-hidden z-50"
      style={{
        background: "var(--bg-surface)",
        border: "1.5px solid var(--border)",
        boxShadow: "var(--shadow-lg)",
        maxHeight: "360px",
        overflowY: "auto",
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-2.5 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}
      >
        <span className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
          Slash Commands
        </span>
        <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
          ↑↓ navigate · Enter select · Esc close
        </span>
      </div>

      {orderedCategories.map((category) => (
        <div key={category}>
          {/* Category label */}
          <div
            className="px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-widest"
            style={{ color: "var(--text-muted)", background: "var(--bg)" }}
          >
            {category}
          </div>

          {grouped[category].map((cmd) => {
            const isSelected = flatIdx === selectedIndex;
            const currentIdx = flatIdx;
            flatIdx++;

            return (
              <button
                key={cmd.name}
                ref={isSelected ? selectedRef : undefined}
                onClick={() => onSelect(cmd)}
                className="w-full flex items-start gap-3 px-4 py-2.5 text-left transition-colors duration-100"
                style={{
                  background: isSelected ? "var(--bg-active)" : "transparent",
                  borderLeft: isSelected ? "2px solid var(--accent)" : "2px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                  }
                }}
              >
                {/* Command name + args */}
                <div className="flex items-baseline gap-1.5 min-w-[160px]">
                  <span
                    className="text-[13px] font-mono font-semibold"
                    style={{ color: "var(--accent)" }}
                  >
                    /{cmd.name}
                  </span>
                  {cmd.args && (
                    <span className="text-[11.5px] font-mono" style={{ color: "var(--text-muted)" }}>
                      {cmd.args}
                    </span>
                  )}
                  {cmd.aliases && cmd.aliases.length > 0 && (
                    <span className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                      · {cmd.aliases.map((a) => `/${a}`).join(", ")}
                    </span>
                  )}
                </div>

                {/* Description */}
                <span className="text-[12.5px] leading-snug flex-1" style={{ color: "var(--text-secondary)" }}>
                  {cmd.description}
                </span>
              </button>
            );
          })}
        </div>
      ))}

      {/* Footer count */}
      <div
        className="px-4 py-2 text-[11px]"
        style={{ borderTop: "1px solid var(--border)", color: "var(--text-muted)", background: "var(--bg)" }}
      >
        {filtered.length} command{filtered.length !== 1 ? "s" : ""}
      </div>
    </div>
  );
}
