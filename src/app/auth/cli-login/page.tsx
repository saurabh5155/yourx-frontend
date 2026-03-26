"use client";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { api, getToken } from "@/lib/api";
import { Sparkles, Terminal, CheckCircle2, XCircle, Loader2, ShieldCheck, LogIn } from "lucide-react";

type Stage = "checking" | "login_required" | "ready_to_authorize" | "authorizing" | "done" | "error";

export default function CLILoginPage() {
  const searchParams = useSearchParams();
  const state = searchParams.get("state") ?? "";

  const authUser = useSelector((s: RootState) => s.auth.user);
  const [stage, setStage] = useState<Stage>("checking");
  const [errorMsg, setErrorMsg] = useState("");
  const [username, setUsername] = useState("");

  /* ── Determine initial state ──────────────────────────── */
  useEffect(() => {
    if (!state) {
      setStage("error");
      setErrorMsg("Missing state parameter. Please re-run `yourx login` in your terminal.");
      return;
    }

    const token = getToken();
    if (token && authUser) {
      // Already logged in in browser
      setUsername(authUser.username || authUser.email || "");
      setStage("ready_to_authorize");
    } else {
      setStage("login_required");
    }
  }, [state, authUser]);

  /* ── After login in this tab, re-check ────────────────── */
  useEffect(() => {
    const token = getToken();
    if (token && authUser && stage === "login_required") {
      setUsername(authUser.username || authUser.email || "");
      setStage("ready_to_authorize");
    }
  }, [authUser, stage]);

  /* ── Authorize CLI ────────────────────────────────────── */
  const authorize = useCallback(async () => {
    setStage("authorizing");
    try {
      await api.cliComplete(state);
      setStage("done");
    } catch (err: any) {
      setStage("error");
      setErrorMsg(err?.message ?? "Authorization failed. Please try again.");
    }
  }, [state]);

  /* ── Redirect to login, preserving state ─────────────── */
  const goToLogin = () => {
    // Encode return URL so after login it comes back here
    const returnUrl = encodeURIComponent(`/auth/cli-login?state=${state}`);
    window.location.href = `/login?next=${returnUrl}`;
  };

  /* ── Shared card wrapper ──────────────────────────────── */
  const Card = ({ children }: { children: React.ReactNode }) => (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "var(--bg)" }}
    >
      <div
        className="w-full max-w-[420px] rounded-3xl overflow-hidden animate-fade-up"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        {/* Brand header */}
        <div
          className="px-8 pt-8 pb-6 text-center"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <div
            className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{
              background: "var(--accent)",
              boxShadow: "0 4px 16px rgba(217,119,87,0.35)",
            }}
          >
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h1
            className="text-[22px] font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            YOURX AI
          </h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--text-muted)" }}>
            CLI Authorization
          </p>
        </div>

        <div className="p-8">{children}</div>
      </div>
    </div>
  );

  /* ── Checking ─────────────────────────────────────────── */
  if (stage === "checking") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-4 py-4">
          <Loader2
            className="w-10 h-10 animate-spin"
            style={{ color: "var(--accent)" }}
          />
          <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Checking session…
          </p>
        </div>
      </Card>
    );
  }

  /* ── Login required ───────────────────────────────────── */
  if (stage === "login_required") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-5 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ background: "var(--accent-soft)" }}
          >
            <Terminal className="w-7 h-7" style={{ color: "var(--accent)" }} />
          </div>

          <div>
            <h2
              className="text-[17px] font-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              CLI is requesting access
            </h2>
            <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Sign in to your YOURX AI account to authorize the terminal.
              Your token will be securely transferred to the CLI.
            </p>
          </div>

          {/* Security badges */}
          <div className="w-full grid grid-cols-2 gap-2">
            {[
              ["Single-use token", "🔑"],
              ["Expires in 5 min", "⏱"],
              ["localhost only", "🔒"],
              ["Encrypted transfer", "🛡"],
            ].map(([label, icon]) => (
              <div
                key={label}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12px]"
                style={{
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                }}
              >
                <span>{icon}</span>
                {label}
              </div>
            ))}
          </div>

          <button
            onClick={goToLogin}
            className="w-full py-3 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-all duration-150"
            style={{
              background: "var(--accent)",
              color: "#fff",
              boxShadow: "0 2px 10px rgba(217,119,87,0.30)",
            }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLElement).style.background = "var(--accent-hover)")
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLElement).style.background = "var(--accent)")
            }
          >
            <LogIn className="w-4 h-4" />
            Sign In to Authorize
          </button>

          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            This tab was opened by <code style={{ color: "var(--text-accent)" }}>yourx login</code>{" "}
            in your terminal.
          </p>
        </div>
      </Card>
    );
  }

  /* ── Ready to authorize ───────────────────────────────── */
  if (stage === "ready_to_authorize") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-5 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ background: "var(--accent-soft)" }}
          >
            <ShieldCheck className="w-7 h-7" style={{ color: "var(--accent)" }} />
          </div>

          <div>
            <h2
              className="text-[17px] font-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              Authorize YOURX CLI
            </h2>
            <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Signed in as{" "}
              <span className="font-semibold" style={{ color: "var(--text-accent)" }}>
                {username}
              </span>
              .
              <br />
              Clicking below will securely transfer your session token to the terminal.
            </p>
          </div>

          {/* Permission list */}
          <div
            className="w-full rounded-2xl p-4 space-y-2.5 text-left"
            style={{
              background: "var(--bg)",
              border: "1px solid var(--border)",
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-wider mb-3"
              style={{ color: "var(--text-muted)" }}
            >
              The CLI will be able to:
            </p>
            {[
              "Run the AI agent on your behalf",
              "Read and write files in your working directory",
              "Execute terminal commands with your approval",
              "Access your personal LLM configuration",
            ].map((perm) => (
              <div key={perm} className="flex items-start gap-2.5">
                <div
                  className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: "rgba(34,197,94,0.12)" }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                </div>
                <span className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  {perm}
                </span>
              </div>
            ))}
          </div>

          <div className="w-full space-y-2">
            <button
              onClick={authorize}
              className="w-full py-3 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-all duration-150"
              style={{
                background: "var(--accent)",
                color: "#fff",
                boxShadow: "0 2px 10px rgba(217,119,87,0.30)",
              }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLElement).style.background = "var(--accent-hover)")
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLElement).style.background = "var(--accent)")
              }
            >
              <Terminal className="w-4 h-4" />
              Authorize CLI
            </button>

            <button
              onClick={() => window.close()}
              className="w-full py-2.5 rounded-xl text-[13px] transition-all duration-150"
              style={{
                background: "transparent",
                color: "var(--text-muted)",
                border: "1px solid var(--border)",
              }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLElement).style.borderColor = "var(--border-mid)")
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")
              }
            >
              Cancel
            </button>
          </div>

          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Token expires in <strong>5 minutes</strong> · Single-use · Stored at{" "}
            <code style={{ color: "var(--text-accent)" }}>~/.yourx/credentials.json</code>
          </p>
        </div>
      </Card>
    );
  }

  /* ── Authorizing ──────────────────────────────────────── */
  if (stage === "authorizing") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-4 py-6">
          <Loader2
            className="w-10 h-10 animate-spin"
            style={{ color: "var(--accent)" }}
          />
          <p className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Securely transferring token to CLI…
          </p>
        </div>
      </Card>
    );
  }

  /* ── Done ─────────────────────────────────────────────── */
  if (stage === "done") {
    return (
      <Card>
        <div className="flex flex-col items-center gap-5 text-center py-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.22)" }}
          >
            <CheckCircle2 className="w-8 h-8 text-green-500" />
          </div>

          <div>
            <h2
              className="text-[18px] font-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              CLI Authorized!
            </h2>
            <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Your terminal is now authenticated. You can close this tab and
              return to the terminal — YOURX AI is ready.
            </p>
          </div>

          <div
            className="w-full rounded-2xl p-4 text-left"
            style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
          >
            <p className="text-[11.5px] font-mono" style={{ color: "var(--text-muted)" }}>
              $ yourx
            </p>
            <p className="text-[11.5px] font-mono mt-1" style={{ color: "var(--text-accent)" }}>
              ✓ Logged in · Session started
            </p>
          </div>

          <button
            onClick={() => window.close()}
            className="w-full py-3 rounded-xl text-[14px] font-semibold transition-all duration-150"
            style={{
              background: "var(--accent)",
              color: "#fff",
              boxShadow: "0 2px 10px rgba(217,119,87,0.30)",
            }}
          >
            Close Tab
          </button>
        </div>
      </Card>
    );
  }

  /* ── Error ────────────────────────────────────────────── */
  return (
    <Card>
      <div className="flex flex-col items-center gap-5 text-center py-4">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.20)" }}
        >
          <XCircle className="w-8 h-8 text-red-500" />
        </div>

        <div>
          <h2 className="text-[18px] font-bold mb-2" style={{ color: "var(--text-primary)" }}>
            Authorization Failed
          </h2>
          <p className="text-[13.5px] leading-relaxed" style={{ color: "#ef4444" }}>
            {errorMsg}
          </p>
        </div>

        <button
          onClick={() => window.close()}
          className="w-full py-3 rounded-xl text-[14px] font-semibold transition-all duration-150"
          style={{ background: "var(--border-mid)", color: "var(--text-secondary)" }}
        >
          Close Tab
        </button>
      </div>
    </Card>
  );
}
