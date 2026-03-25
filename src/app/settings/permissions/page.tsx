"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { RotateCcw, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";

type Level = "allow" | "ask" | "deny";

interface PermissionEntry {
  tool_name: string;
  level: Level;
  is_override: boolean;
  category?: string;
  availability?: string[];
}

const LEVEL_CONFIG: Record<Level, { label: string; color: string; icon: React.ReactNode; desc: string }> = {
  allow: {
    label: "Allow",
    color: "border-green-500/50 bg-green-500/10 text-green-400",
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
    desc: "Execute immediately with no prompt",
  },
  ask: {
    label: "Ask",
    color: "border-yellow-500/50 bg-yellow-500/10 text-yellow-400",
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
    desc: "Ask for approval each time",
  },
  deny: {
    label: "Deny",
    color: "border-red-500/50 bg-red-500/10 text-red-400",
    icon: <ShieldX className="w-3.5 h-3.5" />,
    desc: "Never execute and return an error",
  },
};

const TOOL_DESCRIPTIONS: Record<string, string> = {
  web_fetch: "Fetch content from a URL",
  web_search: "Search the web",
  "github-list-repositories": "List repositories from the connected GitHub account",
  "github-get-repository": "Read repository details and README preview",
  "notion-fetch": "Read a page or database from Notion",
  "notion-get-comments": "Read comments from Notion content",
  "notion-get-teams": "List teamspaces or teams",
  "notion-get-users": "List users in the connected workspace",
  "notion-search": "Search pages and databases",
  "notion-create-comment": "Create a new comment",
  "notion-create-database": "Create a database",
  "notion-create-pages": "Create pages in Notion",
  "notion-create-view": "Create a database view",
  "notion-duplicate-page": "Duplicate a page",
  "notion-move-pages": "Move pages between locations",
  "notion-update-data-source": "Update a database or data source",
  "notion-update-page": "Update page content or properties",
  "notion-update-view": "Update a saved view",
};

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<PermissionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function refreshPermissions() {
    const data = await api.getPermissions("browser");
    setPermissions(data.permissions ?? []);
  }

  useEffect(() => {
    refreshPermissions().catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function handleChange(toolName: string, newLevel: Level) {
    setSaving(toolName);
    setMessage("");
    try {
      await api.updatePermissions({ [toolName]: newLevel });
      await refreshPermissions();
      setMessage(`Updated ${toolName} to ${newLevel}.`);
    } catch (err: any) {
      setMessage(err?.message ?? "Failed to update.");
    } finally {
      setSaving(null);
    }
  }

  async function handleReset(toolName: string) {
    setSaving(`${toolName}_reset`);
    setMessage("");
    try {
      await api.resetPermission(toolName);
      await refreshPermissions();
      setMessage(`Reset ${toolName} to default.`);
    } catch (err: any) {
      setMessage(err?.message ?? "Failed to reset.");
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400 text-sm">Loading browser permissions...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-white mb-1">Browser Permissions</h1>
      <p className="text-gray-400 text-sm mb-3">
        This page manages browser-safe tools only. Local filesystem, terminal, and code-editing
        tools are CLI-only and are approved interactively when needed.
      </p>
      <p className="text-gray-500 text-xs mb-8">
        Connector and MCP tools are best managed from the Connectors page. Security rules still
        block sensitive paths, secrets, and destructive actions.
      </p>

      <div className="flex gap-4 mb-8">
        {(Object.entries(LEVEL_CONFIG) as [Level, typeof LEVEL_CONFIG[Level]][]).map(([lvl, cfg]) => (
          <div key={lvl} className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg border ${cfg.color}`}>
            {cfg.icon} {cfg.label}
          </div>
        ))}
      </div>

      {message && <p className="text-sm text-green-400 mb-4">{message}</p>}

      <div className="space-y-2">
        {permissions.map((entry) => {
          const desc = TOOL_DESCRIPTIONS[entry.tool_name] ?? entry.tool_name;
          const isSaving = saving === entry.tool_name || saving === `${entry.tool_name}_reset`;

          return (
            <div
              key={entry.tool_name}
              className="flex items-center gap-4 bg-yourx-surface border border-yourx-border rounded-xl px-4 py-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm text-white">{entry.tool_name}</span>
                  {entry.category && (
                    <span className="text-[10px] bg-white/5 text-gray-400 px-1.5 py-0.5 rounded uppercase">
                      {entry.category}
                    </span>
                  )}
                  {entry.is_override && (
                    <span className="text-[10px] bg-yourx-primary/20 text-yourx-primary px-1.5 py-0.5 rounded font-medium">
                      custom
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
              </div>

              <div className="flex gap-1">
                {(["allow", "ask", "deny"] as Level[]).map((lvl) => {
                  const cfg = LEVEL_CONFIG[lvl];
                  const active = entry.level === lvl;
                  return (
                    <button
                      key={lvl}
                      onClick={() => handleChange(entry.tool_name, lvl)}
                      disabled={isSaving || active}
                      title={cfg.desc}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? cfg.color
                          : "border-yourx-border text-gray-500 hover:text-white hover:border-gray-500"
                      } disabled:cursor-not-allowed`}
                    >
                      {cfg.icon}
                      <span className="hidden sm:inline">{cfg.label}</span>
                    </button>
                  );
                })}
              </div>

              {entry.is_override && (
                <button
                  onClick={() => handleReset(entry.tool_name)}
                  disabled={isSaving}
                  title="Reset to default"
                  className="text-gray-600 hover:text-gray-300 transition-colors disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
