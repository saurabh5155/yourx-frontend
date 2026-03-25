"use client";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { AppDispatch } from "@/store";
import { removePendingRequest, PendingPermission } from "@/store/permissionSlice";
import { api } from "@/lib/api";
import {
  ShieldAlert, Terminal, FileEdit, Trash2, Globe, Check, X,
} from "lucide-react";

const TOOL_META: Record<
  string,
  { icon: React.ReactNode; risk: "low" | "medium" | "high"; label: string }
> = {
  write_file:  { icon: <FileEdit className="w-4 h-4" />,  risk: "medium", label: "Write File" },
  create_file: { icon: <FileEdit className="w-4 h-4" />,  risk: "medium", label: "Create File" },
  edit_file:   { icon: <FileEdit className="w-4 h-4" />,  risk: "medium", label: "Edit File" },
  delete_file: { icon: <Trash2   className="w-4 h-4" />,  risk: "high",   label: "Delete File" },
  run_command: { icon: <Terminal  className="w-4 h-4" />,  risk: "high",   label: "Run Command" },
  web_fetch:   { icon: <Globe    className="w-4 h-4" />,  risk: "low",    label: "Fetch URL" },
};

const RISK = {
  low: {
    bg:     "rgba(59,130,246,0.07)",
    border: "rgba(59,130,246,0.22)",
    icon:   "#3b82f6",
    badge:  { bg: "rgba(59,130,246,0.12)", text: "#3b82f6" },
    label:  "Low risk",
  },
  medium: {
    bg:     "rgba(234,179,8,0.07)",
    border: "rgba(234,179,8,0.24)",
    icon:   "#ca8a04",
    badge:  { bg: "rgba(234,179,8,0.12)", text: "#ca8a04" },
    label:  "Medium risk",
  },
  high: {
    bg:     "rgba(239,68,68,0.07)",
    border: "rgba(239,68,68,0.22)",
    icon:   "#ef4444",
    badge:  { bg: "rgba(239,68,68,0.10)", text: "#ef4444" },
    label:  "High risk",
  },
};

function ArgPreview({
  toolName,
  args,
}: {
  toolName: string;
  args: Record<string, unknown>;
}) {
  const lines: string[] = [];
  if (toolName === "run_command") {
    lines.push(`$ ${args.command ?? ""}`);
    if (args.cwd) lines.push(`  cwd: ${args.cwd}`);
  } else if (toolName === "web_fetch") {
    lines.push(String(args.url ?? ""));
  } else if (args.path) {
    lines.push(String(args.path));
    if ((toolName === "edit_file" || toolName === "write_file") && args.old_string) {
      const s = String(args.old_string);
      lines.push(`  replacing: "${s.slice(0, 60)}${s.length > 60 ? "…" : ""}"`);
    }
  } else {
    Object.entries(args)
      .slice(0, 3)
      .forEach(([k, v]) => lines.push(`${k}: ${String(v).slice(0, 80)}`));
  }

  return (
    <pre
      className="text-[12px] font-mono rounded-xl px-3.5 py-2.5 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed"
      style={{
        background: "var(--code-bg)",
        border: "1px solid var(--code-border)",
        color: "var(--text-secondary)",
      }}
    >
      {lines.join("\n")}
    </pre>
  );
}

interface Props {
  request: PendingPermission;
}

export function PermissionDialog({ request }: Props) {
  const dispatch = useDispatch<AppDispatch>();
  const [loading, setLoading] = useState<"allow" | "deny" | null>(null);

  const meta = TOOL_META[request.toolName] ?? {
    icon: <ShieldAlert className="w-4 h-4" />,
    risk: "medium" as const,
    label: request.toolName,
  };
  const risk = RISK[meta.risk];

  async function handleDecision(approved: boolean) {
    setLoading(approved ? "allow" : "deny");
    try {
      approved
        ? await api.approveToolRequest(request.requestId)
        : await api.denyToolRequest(request.requestId);
    } catch {}
    dispatch(removePendingRequest(request.requestId));
  }

  return (
    <div
      className="animate-fade-up rounded-2xl p-4 space-y-3"
      style={{
        background: risk.bg,
        border: `1px solid ${risk.border}`,
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <span style={{ color: risk.icon }}>{meta.icon}</span>
        <span className="text-[13.5px] font-medium flex-1" style={{ color: "var(--text-primary)" }}>
          YOURX AI wants to run{" "}
          <span className="font-semibold font-mono" style={{ color: risk.icon }}>
            {meta.label}
          </span>
        </span>
        <span
          className="text-[10.5px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full"
          style={{
            background: risk.badge.bg,
            color: risk.badge.text,
          }}
        >
          {risk.label}
        </span>
      </div>

      {/* Args */}
      <ArgPreview toolName={request.toolName} args={request.toolArgs} />

      {/* Buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleDecision(true)}
          disabled={loading !== null}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: "#16a34a", color: "#fff" }}
          onMouseEnter={(e) => {
            if (!loading) (e.currentTarget as HTMLElement).style.background = "#15803d";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "#16a34a";
          }}
        >
          {loading === "allow" ? (
            <span className="flex items-center gap-1.5">
              <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Approving…
            </span>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              Allow
            </>
          )}
        </button>

        <button
          onClick={() => handleDecision(false)}
          disabled={loading !== null}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: "rgba(239,68,68,0.10)",
            color: "#ef4444",
            border: "1px solid rgba(239,68,68,0.22)",
          }}
          onMouseEnter={(e) => {
            if (!loading) (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.18)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.background = "rgba(239,68,68,0.10)";
          }}
        >
          {loading === "deny" ? (
            <span className="flex items-center gap-1.5">
              <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Denying…
            </span>
          ) : (
            <>
              <X className="w-3.5 h-3.5" strokeWidth={2.5} />
              Deny
            </>
          )}
        </button>

        <span
          className="ml-auto text-[11px]"
          style={{ color: "var(--text-muted)" }}
        >
          Auto-denies in 60s
        </span>
      </div>
    </div>
  );
}
