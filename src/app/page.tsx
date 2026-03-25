import Link from "next/link";
import { Bot, Terminal, Plug, Brain, ArrowRight, Sparkles } from "lucide-react";

const FEATURES = [
  {
    icon: Bot,
    title: "AI Agent",
    desc: "Multi-step autonomous task execution with tool use",
    href: "/chat",
    color: "#d97757",
    bg: "rgba(217,119,87,0.10)",
  },
  {
    icon: Terminal,
    title: "CLI Tools",
    desc: "Read, write, edit files & run terminal commands",
    href: "/chat",
    color: "#7c3aed",
    bg: "rgba(124,58,237,0.10)",
  },
  {
    icon: Plug,
    title: "Connectors",
    desc: "GitHub, Notion, and third-party integrations",
    href: "/connectors",
    color: "#0ea5e9",
    bg: "rgba(14,165,233,0.10)",
  },
  {
    icon: Brain,
    title: "Memory",
    desc: "Persistent session and conversation history",
    href: "/memory",
    color: "#16a34a",
    bg: "rgba(22,163,74,0.10)",
  },
];

export default function Home() {
  return (
    <div
      className="flex flex-col min-h-screen"
      style={{ background: "var(--bg)" }}
    >
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        {/* Logo mark */}
        <div
          className="w-16 h-16 rounded-3xl flex items-center justify-center mb-6"
          style={{
            background: "var(--accent)",
            boxShadow: "0 6px 24px rgba(217,119,87,0.35)",
          }}
        >
          <Sparkles className="w-8 h-8 text-white" />
        </div>

        <h1
          className="text-[42px] font-bold tracking-tight mb-3"
          style={{ color: "var(--text-primary)", letterSpacing: "-0.03em" }}
        >
          YOURX{" "}
          <span style={{ color: "var(--accent)" }}>AI</span>
        </h1>

        <p
          className="text-[17px] max-w-md mb-10 leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          An autonomous coding agent and AI operating system — built for developers.
        </p>

        <Link
          href="/chat"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-[15px] font-semibold transition-all duration-150"
          style={{
            background: "var(--accent)",
            color: "#fff",
            boxShadow: "0 4px 16px rgba(217,119,87,0.35)",
          }}
        >
          Start chatting
          <ArrowRight className="w-4 h-4" />
        </Link>

        {/* Feature grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full mt-16">
          {FEATURES.map(({ icon: Icon, title, desc, href, color, bg }) => (
            <Link
              key={title}
              href={href}
              className="flex items-start gap-4 p-5 rounded-2xl text-left transition-all duration-150 group"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
              }}
              onMouseOver={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = color;
                (e.currentTarget as HTMLElement).style.boxShadow = `0 4px 16px ${color}22`;
              }}
              onMouseOut={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                (e.currentTarget as HTMLElement).style.boxShadow = "none";
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: bg, color }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3
                  className="text-[14px] font-semibold mb-1"
                  style={{ color: "var(--text-primary)" }}
                >
                  {title}
                </h3>
                <p className="text-[13px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                  {desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer
        className="text-center py-5 text-[12px]"
        style={{
          color: "var(--text-muted)",
          borderTop: "1px solid var(--border)",
        }}
      >
        YOURX AI v1.0 · Autonomous Coding Agent
      </footer>
    </div>
  );
}
