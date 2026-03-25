"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MessageSquare, Plug, Brain, House, LogOut,
  Settings, ShieldCheck, ChevronRight, Sparkles, X,
} from "lucide-react";
import { clsx } from "clsx";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { logout } from "@/store/authSlice";
import { api } from "@/lib/api";

const NAV = [
  { href: "/",                 label: "Home",          icon: House },
  { href: "/chat",             label: "Chat",          icon: MessageSquare },
  { href: "/connectors",       label: "Connectors",    icon: Plug },
  { href: "/memory",           label: "Memory",        icon: Brain },
  { href: "/settings/permissions", label: "Permissions", icon: ShieldCheck },
];

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { user, isAuthenticated } = useSelector((s: RootState) => s.auth);

  async function handleLogout() {
    try { await api.logout(); } catch {}
    dispatch(logout());
    router.push("/login");
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || user.email?.[0]?.toUpperCase()
    : "?";

  return (
    <aside
      className="w-[260px] flex-shrink-0 flex flex-col h-full"
      style={{
        background: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* ── Logo ─────────────────────────────────────────── */}
      <div
        className="flex items-center gap-2.5 px-5 py-5"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: "var(--accent)", boxShadow: "0 2px 8px rgba(217,119,87,0.35)" }}
        >
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1">
          <span className="font-bold text-[15px] tracking-tight" style={{ color: "var(--text-primary)" }}>
            YOURX
          </span>
          <span className="font-bold text-[15px] tracking-tight" style={{ color: "var(--text-accent)" }}>
            {" "}AI
          </span>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Navigation ───────────────────────────────────── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150",
                active
                  ? "font-semibold"
                  : "hover:translate-x-0.5"
              )}
              style={
                active
                  ? {
                      background: "var(--bg-active)",
                      color: "var(--accent)",
                    }
                  : {
                      color: "var(--text-secondary)",
                    }
              }
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
                  (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.background = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
                }
              }}
            >
              <Icon className="w-[17px] h-[17px] flex-shrink-0" />
              <span className="flex-1">{label}</span>
              {active && <ChevronRight className="w-3 h-3 opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom section ───────────────────────────────── */}
      <div
        className="px-3 py-3 space-y-1"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        {isAuthenticated && user ? (
          <>
            {/* Settings link */}
            <Link
              href="/settings"
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150"
              style={{ color: "var(--text-secondary)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "var(--bg-hover)";
                (e.currentTarget as HTMLElement).style.color = "var(--text-primary)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "transparent";
                (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)";
              }}
            >
              <Settings className="w-4 h-4 flex-shrink-0" />
              <span>LLM Settings</span>
            </Link>

            {/* User card */}
            <div
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl mt-1"
              style={{ background: "var(--bg-hover)" }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
                style={{ background: "var(--accent)" }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>
                  {user.email}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="flex-shrink-0 p-1.5 rounded-lg transition-colors hover:bg-red-500/10"
                style={{ color: "var(--text-muted)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "#ef4444";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "var(--text-muted)";
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="px-3 py-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
            YOURX AI v1.0
          </div>
        )}
      </div>
    </aside>
  );
}
