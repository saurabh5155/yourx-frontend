"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { setConnectors, setLoading } from "@/store/connectorSlice";
import { api } from "@/lib/api";
import { BookOpen, CheckCircle, Github, Plug, ShieldAlert, ShieldCheck, ShieldX, XCircle } from "lucide-react";

type Level = "allow" | "ask" | "deny";

interface GitHubRepo {
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string;
}

interface GitHubConnectorDetails {
  configured: boolean;
  username: string;
  display_name: string;
  avatar_url: string;
  profile_url: string;
  repo_count: number;
  repos: GitHubRepo[];
}

interface NotionItem {
  id: string;
  title: string;
  url: string;
  object: string;
}

interface NotionConnectorDetails {
  configured: boolean;
  workspace_name: string;
  workspace_icon: string;
  workspace_id: string;
  owner_type: string;
  bot_id: string;
  page_count: number;
  pages: NotionItem[];
}

interface PermissionEntry {
  tool_name: string;
  level: Level;
  is_override: boolean;
}

const LEVEL_CONFIG: Record<Level, { label: string; className: string; icon: React.ReactNode }> = {
  allow: {
    label: "Always allow",
    className: "border-green-500/40 bg-green-500/10 text-green-400",
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
  },
  ask: {
    label: "Needs approval",
    className: "border-yellow-500/40 bg-yellow-500/10 text-yellow-400",
    icon: <ShieldAlert className="w-3.5 h-3.5" />,
  },
  deny: {
    label: "Blocked",
    className: "border-red-500/40 bg-red-500/10 text-red-400",
    icon: <ShieldX className="w-3.5 h-3.5" />,
  },
};

const NOTION_READ_TOOLS = [
  "notion-fetch",
  "notion-get-comments",
  "notion-get-teams",
  "notion-get-users",
  "notion-search",
] as const;

const NOTION_WRITE_TOOLS = [
  "notion-create-comment",
  "notion-create-database",
  "notion-create-pages",
  "notion-create-view",
  "notion-duplicate-page",
  "notion-move-pages",
  "notion-update-data-source",
  "notion-update-page",
  "notion-update-view",
] as const;

const NOTION_TOOL_DESCRIPTIONS: Record<string, string> = {
  "notion-fetch": "Read a page or database from Notion",
  "notion-get-comments": "Read comments from Notion content",
  "notion-get-teams": "List teamspaces or teams",
  "notion-get-users": "List users in the connected workspace",
  "notion-search": "Search pages and databases",
  "notion-create-comment": "Create a new comment",
  "notion-create-database": "Create a database",
  "notion-create-pages": "Create one or more pages",
  "notion-create-view": "Create a database view",
  "notion-duplicate-page": "Duplicate an existing page",
  "notion-move-pages": "Move pages between locations",
  "notion-update-data-source": "Update a database or data source",
  "notion-update-page": "Edit page content or properties",
  "notion-update-view": "Update a saved view",
};

export default function ConnectorsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const searchParams = useSearchParams();
  const { connectors, loading } = useSelector((s: RootState) => s.connectors);
  const [github, setGitHub] = useState<GitHubConnectorDetails | null>(null);
  const [notion, setNotion] = useState<NotionConnectorDetails | null>(null);
  const [notionPermissions, setNotionPermissions] = useState<PermissionEntry[]>([]);
  const [githubLoading, setGitHubLoading] = useState(false);
  const [notionLoading, setNotionLoading] = useState(false);
  const [permissionSaving, setPermissionSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      dispatch(setLoading(true));
      setError("");
      try {
        const [connectorData, githubData, notionData, permissionData] = await Promise.all([
          api.getConnectors(),
          api.getGitHubConnector(),
          api.getNotionConnector(),
          api.getPermissions("browser"),
        ]);
        dispatch(setConnectors(connectorData));
        setGitHub(githubData);
        setNotion(notionData);
        setNotionPermissions(
          (permissionData.permissions ?? []).filter((entry: PermissionEntry) =>
            entry.tool_name.startsWith("notion-")
          )
        );
      } catch (err: any) {
        setError(err?.message ?? "Could not load connectors.");
      } finally {
        dispatch(setLoading(false));
      }
    }

    load();
  }, [dispatch]);

  useEffect(() => {
    const githubStatus = searchParams.get("github");
    const githubError = searchParams.get("github_error");
    const notionStatus = searchParams.get("notion");
    const notionError = searchParams.get("notion_error");

    if (githubStatus === "connected") {
      setMessage("GitHub connected successfully.");
      setError("");
      return;
    }
    if (notionStatus === "connected") {
      setMessage("Notion connected successfully.");
      setError("");
      return;
    }
    if (githubError) {
      setError(githubError);
      setMessage("");
      return;
    }
    if (notionError) {
      setError(notionError);
      setMessage("");
    }
  }, [searchParams]);

  async function refreshConnectors() {
    dispatch(setLoading(true));
    try {
      const [connectorData, githubData, notionData, permissionData] = await Promise.all([
        api.getConnectors(),
        api.getGitHubConnector(),
        api.getNotionConnector(),
        api.getPermissions("browser"),
      ]);
      dispatch(setConnectors(connectorData));
      setGitHub(githubData);
      setNotion(notionData);
      setNotionPermissions(
        (permissionData.permissions ?? []).filter((entry: PermissionEntry) =>
          entry.tool_name.startsWith("notion-")
        )
      );
    } finally {
      dispatch(setLoading(false));
    }
  }

  async function handleNotionPermissionChange(toolName: string, level: Level) {
    setPermissionSaving(toolName);
    setMessage("");
    setError("");
    try {
      const data = await api.updatePermissions({ [toolName]: level });
      setNotionPermissions(
        (data.permissions ?? []).filter((entry: PermissionEntry) =>
          entry.tool_name.startsWith("notion-")
        )
      );
      setMessage(`Updated ${toolName} to ${LEVEL_CONFIG[level].label.toLowerCase()}.`);
    } catch (err: any) {
      setError(err?.message ?? "Could not update Notion tool permission.");
    } finally {
      setPermissionSaving(null);
    }
  }

  async function handleGitHubConnect() {
    setGitHubLoading(true);
    setMessage("");
    setError("");
    try {
      const data = await api.getGitHubOAuthStart();
      window.location.href = data.auth_url;
    } catch (err: any) {
      setError(err?.message ?? "Could not start GitHub authorization.");
      setGitHubLoading(false);
    }
  }

  async function handleGitHubDisconnect() {
    setGitHubLoading(true);
    setMessage("");
    setError("");
    try {
      await api.disconnectGitHub();
      setGitHub({
        configured: false,
        username: "",
        display_name: "",
        avatar_url: "",
        profile_url: "",
        repo_count: 0,
        repos: [],
      });
      setMessage("GitHub disconnected.");
      await refreshConnectors();
    } catch (err: any) {
      setError(err?.message ?? "Could not disconnect GitHub.");
    } finally {
      setGitHubLoading(false);
    }
  }

  async function handleNotionConnect() {
    setNotionLoading(true);
    setMessage("");
    setError("");
    try {
      const data = await api.getNotionOAuthStart();
      window.location.href = data.auth_url;
    } catch (err: any) {
      setError(err?.message ?? "Could not start Notion authorization.");
      setNotionLoading(false);
    }
  }

  async function handleNotionDisconnect() {
    setNotionLoading(true);
    setMessage("");
    setError("");
    try {
      await api.disconnectNotion();
      setNotion({
        configured: false,
        workspace_name: "",
        workspace_icon: "",
        workspace_id: "",
        owner_type: "",
        bot_id: "",
        page_count: 0,
        pages: [],
      });
      setMessage("Notion disconnected.");
      await refreshConnectors();
    } catch (err: any) {
      setError(err?.message ?? "Could not disconnect Notion.");
    } finally {
      setNotionLoading(false);
    }
  }

  const otherConnectors = connectors.filter((c) => c.name !== "GitHub" && c.name !== "Notion");

  return (
    <div className="p-8">
      <div className="flex items-center gap-3 mb-8">
        <Plug className="w-6 h-6 text-yourx-primary" />
        <h1 className="text-2xl font-bold">Connectors</h1>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : (
        <div className="grid gap-6 max-w-4xl">
          {message && <p className="text-sm text-green-400">{message}</p>}
          {error && <p className="text-sm text-red-400">{error}</p>}

          <section className="rounded-2xl bg-yourx-surface border border-yourx-border p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/5 border border-yourx-border flex items-center justify-center">
                  <Github className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">GitHub</h2>
                  <p className="text-sm text-gray-400">
                    Connect GitHub to authorize with OAuth and view your repositories here.
                  </p>
                </div>
              </div>
              <StatusBadge configured={!!github?.configured} />
            </div>

            {!github?.configured ? (
              <ConnectPrompt
                text="Click connect to open GitHub, approve access, and return here automatically."
                buttonText={githubLoading ? "Opening GitHub..." : "Connect with GitHub"}
                onClick={handleGitHubConnect}
                disabled={githubLoading}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {github.avatar_url ? (
                      <img
                        src={github.avatar_url}
                        alt={github.username}
                        className="w-14 h-14 rounded-full border border-yourx-border"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-white/5 border border-yourx-border" />
                    )}
                    <div>
                      <p className="font-semibold text-white">
                        {github.display_name || github.username}
                      </p>
                      <a
                        href={github.profile_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-yourx-primary hover:underline"
                      >
                        @{github.username}
                      </a>
                      <p className="text-xs text-gray-500 mt-1">
                        {github.repo_count} repositories available
                      </p>
                    </div>
                  </div>

                  <DisconnectButton
                    label={githubLoading ? "Disconnecting..." : "Disconnect"}
                    onClick={handleGitHubDisconnect}
                    disabled={githubLoading}
                  />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Recent Repositories</h3>
                  {github.repos.length === 0 ? (
                    <p className="text-sm text-gray-500">No repositories returned by GitHub.</p>
                  ) : (
                    <div className="grid gap-3">
                      {github.repos.map((repo) => (
                        <a
                          key={repo.full_name}
                          href={repo.html_url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-xl border border-yourx-border bg-yourx-dark/60 px-4 py-3 hover:border-yourx-primary/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-white">{repo.full_name}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {repo.description || "No description"}
                              </p>
                            </div>
                            <span className="text-[10px] uppercase tracking-wider text-gray-500">
                              {repo.private ? "Private" : "Public"}
                            </span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-yourx-surface border border-yourx-border p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/5 border border-yourx-border flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Notion</h2>
                  <p className="text-sm text-gray-400">
                    Connect Notion to authorize a workspace and view recent pages and databases.
                  </p>
                </div>
              </div>
              <StatusBadge configured={!!notion?.configured} />
            </div>

            {!notion?.configured ? (
              <div className="space-y-6">
                <ConnectPrompt
                  text="Click connect to open Notion, approve workspace access, and return here automatically."
                  buttonText={notionLoading ? "Opening Notion..." : "Connect with Notion"}
                  onClick={handleNotionConnect}
                  disabled={notionLoading}
                />
                <NotionPermissionsCard
                  permissions={notionPermissions}
                  savingTool={permissionSaving}
                  onChange={handleNotionPermissionChange}
                />
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/5 border border-yourx-border flex items-center justify-center text-2xl">
                      {notion.workspace_icon || "N"}
                    </div>
                    <div>
                      <p className="font-semibold text-white">
                        {notion.workspace_name || "Notion Workspace"}
                      </p>
                      <p className="text-sm text-gray-400">
                        Owner type: {notion.owner_type || "workspace"}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {notion.page_count} recent pages or databases
                      </p>
                    </div>
                  </div>

                  <DisconnectButton
                    label={notionLoading ? "Disconnecting..." : "Disconnect"}
                    onClick={handleNotionDisconnect}
                    disabled={notionLoading}
                  />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Recent Pages And Databases</h3>
                  {notion.pages.length === 0 ? (
                    <p className="text-sm text-gray-500">No pages or databases returned by Notion.</p>
                  ) : (
                    <div className="grid gap-3">
                      {notion.pages.map((item) => (
                        <a
                          key={item.id}
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-xl border border-yourx-border bg-yourx-dark/60 px-4 py-3 hover:border-yourx-primary/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-medium text-white">{item.title}</p>
                              <p className="text-xs text-gray-500 mt-1">{item.id}</p>
                            </div>
                            <span className="text-[10px] uppercase tracking-wider text-gray-500">
                              {item.object}
                            </span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <NotionPermissionsCard
                  permissions={notionPermissions}
                  savingTool={permissionSaving}
                  onChange={handleNotionPermissionChange}
                />
              </div>
            )}
          </section>

          <section className="grid gap-4 max-w-xl">
            {otherConnectors.map((c) => (
              <div
                key={c.name}
                className="flex items-center justify-between p-5 rounded-xl bg-yourx-surface border border-yourx-border"
              >
                <div>
                  <div className="font-semibold text-white">{c.name}</div>
                  <div className="text-sm text-gray-400 mt-0.5">
                    {c.configured ? "Configured" : "Not configured"}
                  </div>
                </div>
                {c.configured ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400/60" />
                )}
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}

function NotionPermissionsCard({
  permissions,
  savingTool,
  onChange,
}: {
  permissions: PermissionEntry[];
  savingTool: string | null;
  onChange: (toolName: string, level: Level) => void;
}) {
  return (
    <div className="rounded-2xl border border-yourx-border bg-yourx-dark/40 p-5 space-y-6">
      <div>
        <h3 className="text-base font-semibold text-white">Notion MCP</h3>
        <p className="text-sm text-gray-400 mt-1">
          Notion MCP helps you plug tools into your Notion workspace, allowing you to create,
          edit, search and organize content directly from the assistant.
        </p>
        <p className="text-sm text-gray-400 mt-1">
          Tool permissions: choose when the assistant is allowed to use these tools.
        </p>
      </div>

      <PermissionGroup
        title="Read-only tools"
        subtitle="5"
        tools={NOTION_READ_TOOLS}
        permissions={permissions}
        savingTool={savingTool}
        onChange={onChange}
      />

      <PermissionGroup
        title="Write/delete tools"
        subtitle="9"
        tools={NOTION_WRITE_TOOLS}
        permissions={permissions}
        savingTool={savingTool}
        onChange={onChange}
      />
    </div>
  );
}

function PermissionGroup({
  title,
  subtitle,
  tools,
  permissions,
  savingTool,
  onChange,
}: {
  title: string;
  subtitle: string;
  tools: readonly string[];
  permissions: PermissionEntry[];
  savingTool: string | null;
  onChange: (toolName: string, level: Level) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>

      <div className="space-y-2">
        {tools.map((toolName) => {
          const entry = permissions.find((item) => item.tool_name === toolName) ?? {
            tool_name: toolName,
            level: "ask" as Level,
            is_override: false,
          };

          return (
            <div
              key={toolName}
              className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-yourx-border bg-yourx-surface px-4 py-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm text-white">{toolName}</p>
                  {entry.is_override && (
                    <span className="text-[10px] bg-yourx-primary/20 text-yourx-primary px-1.5 py-0.5 rounded font-medium">
                      custom
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {NOTION_TOOL_DESCRIPTIONS[toolName] ?? toolName}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(["allow", "ask", "deny"] as Level[]).map((level) => {
                  const cfg = LEVEL_CONFIG[level];
                  const active = entry.level === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => onChange(toolName, level)}
                      disabled={savingTool === toolName || active}
                      className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                        active
                          ? cfg.className
                          : "border-yourx-border text-gray-500 hover:text-white hover:border-gray-500"
                      } disabled:opacity-60`}
                      title={cfg.label}
                    >
                      {cfg.icon}
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatusBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <span className="text-xs px-2.5 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/30">
      Connected
    </span>
  ) : (
    <span className="text-xs px-2.5 py-1 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">
      Not connected
    </span>
  );
}

function ConnectPrompt({
  text,
  buttonText,
  onClick,
  disabled,
}: {
  text: string;
  buttonText: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-400">{text}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="px-5 py-2.5 rounded-xl bg-yourx-primary text-black font-semibold text-sm hover:bg-yourx-primary/90 transition-colors disabled:opacity-60"
      >
        {buttonText}
      </button>
    </div>
  );
}

function DisconnectButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="px-4 py-2 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-60"
    >
      {label}
    </button>
  );
}
