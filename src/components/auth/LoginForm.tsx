"use client";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useRouter, useSearchParams } from "next/navigation";
import { AppDispatch } from "@/store";
import { loginSuccess } from "@/store/authSlice";
import { api } from "@/lib/api";
import { Eye, EyeOff, Sparkles, ArrowLeft, Check } from "lucide-react";

type Tab = "login" | "register";
type RegisterStage = "form" | "verify";

const LLM_PROVIDERS = [
  { id: "openrouter", label: "OpenRouter",    hint: "Free tier available" },
  { id: "anthropic",  label: "Anthropic",     hint: "Claude models" },
  { id: "openai",     label: "OpenAI",        hint: "GPT models" },
  { id: "ollama",     label: "Ollama",        hint: "Local · No key needed" },
];

/* ── Shared small components ────────────────────────────── */

const inputBase: React.CSSProperties = {
  width: "100%",
  background: "var(--input-bg)",
  border: "1.5px solid var(--input-border)",
  borderRadius: "10px",
  padding: "10px 14px",
  fontSize: "14px",
  color: "var(--text-primary)",
  outline: "none",
  transition: "border-color 0.15s, box-shadow 0.15s",
  fontFamily: "inherit",
};

function Input({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
  autoFocus,
  className,
  maxLength,
  style,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  className?: string;
  maxLength?: number;
  style?: React.CSSProperties;
}) {
  const [show, setShow] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label
        className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5"
        style={{ color: "var(--text-muted)" }}
      >
        {label}
      </label>
      <div className="relative">
        <input
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          maxLength={maxLength}
          className={className}
          style={{
            ...inputBase,
            ...(focused
              ? {
                  borderColor: "var(--accent)",
                  boxShadow: "0 0 0 3px rgba(217,119,87,0.14)",
                }
              : {}),
            ...(isPassword ? { paddingRight: "40px" } : {}),
            ...style,
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function ErrorBanner({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div
      className="flex items-start gap-2 px-3.5 py-3 rounded-xl text-[12.5px] animate-fade-up"
      style={{
        background: "rgba(239,68,68,0.08)",
        border: "1px solid rgba(239,68,68,0.20)",
        color: "#ef4444",
      }}
    >
      {msg}
    </div>
  );
}

function SubmitBtn({
  loading,
  disabled,
  children,
}: {
  loading: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="w-full py-3 rounded-xl text-[14px] font-semibold transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: "var(--accent)",
        color: "#fff",
        boxShadow: "0 2px 10px rgba(217,119,87,0.30)",
      }}
      onMouseEnter={(e) => {
        if (!loading && !disabled)
          (e.currentTarget as HTMLElement).style.background = "var(--accent-hover)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.background = "var(--accent)";
      }}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Please wait…
        </span>
      ) : (
        children
      )}
    </button>
  );
}

/* ── Main component ─────────────────────────────────────── */

export function LoginForm() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Support ?next=/auth/cli-login?state=... redirect after login
  const nextUrl = searchParams.get("next") ?? "/chat";
  const [tab, setTab] = useState<Tab>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register
  const [regStage, setRegStage] = useState<RegisterStage>("form");
  const [regEmail, setRegEmail] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");
  const [regProvider, setRegProvider] = useState("openrouter");
  const [regApiKey, setRegApiKey] = useState("");
  const [regModel, setRegModel] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const clearError = () => setError("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    setLoading(true);
    try {
      const data = await api.login(loginEmail.trim(), loginPassword);
      dispatch(loginSuccess({
        token: data.token,
        user: {
          userId: data.user_id,
          email: data.email,
          username: data.username,
          firstName: data.first_name,
          lastName: data.last_name,
        },
      }));
      router.push(nextUrl);
    } catch (err: any) {
      setError(err?.message ?? "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    if (regPassword !== regPasswordConfirm) {
      setError("Passwords do not match.");
      return;
    }
    if (regProvider !== "ollama" && !regApiKey.trim()) {
      setError(`An API key is required for ${regProvider}.`);
      return;
    }
    setLoading(true);
    try {
      await api.register({
        email: regEmail.trim(),
        username: regUsername.trim(),
        first_name: regFirstName.trim(),
        last_name: regLastName.trim(),
        password: regPassword,
        llm_provider: regProvider,
        llm_api_key: regApiKey.trim(),
        llm_model: regModel.trim(),
      });
      setRegStage("verify");
    } catch (err: any) {
      setError(err?.message ?? "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    clearError();
    setLoading(true);
    try {
      const data = await api.verifyEmail(regEmail.trim(), otpCode.trim());
      dispatch(loginSuccess({
        token: data.token,
        user: {
          userId: data.user_id,
          email: data.email,
          username: data.username,
          firstName: data.first_name,
          lastName: data.last_name,
        },
      }));
      router.push(nextUrl);
    } catch (err: any) {
      setError(err?.message ?? "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    clearError();
    try {
      await api.resendOtp(regEmail);
    } catch (err: any) {
      setError(err?.message ?? "Could not resend code.");
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "var(--bg)" }}
    >
      <div
        className="w-full max-w-[440px] rounded-3xl overflow-hidden animate-fade-up"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        {/* ── Brand header ─────────────────────────────── */}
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
            Secure · Personal · Autonomous
          </p>
        </div>

        {/* ── Tabs (hidden during OTP step) ────────────── */}
        {regStage !== "verify" && (
          <div
            className="flex"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            {(["login", "register"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); clearError(); }}
                className="flex-1 py-3.5 text-[13.5px] font-medium transition-all duration-150 relative"
                style={{
                  color: tab === t ? "var(--text-accent)" : "var(--text-muted)",
                  background: "transparent",
                  borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent",
                }}
              >
                {t === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>
        )}

        <div className="p-8">
          {/* ── Login ─────────────────────────────────── */}
          {tab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Email"
                type="email"
                value={loginEmail}
                onChange={setLoginEmail}
                placeholder="you@example.com"
                required
                autoFocus
              />
              <Input
                label="Password"
                type="password"
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="••••••••"
                required
              />
              <ErrorBanner msg={error} />
              <SubmitBtn loading={loading}>Sign In</SubmitBtn>
              <p className="text-center text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                No account?{" "}
                <button
                  type="button"
                  onClick={() => { setTab("register"); clearError(); }}
                  className="font-semibold transition-colors"
                  style={{ color: "var(--text-accent)" }}
                >
                  Create one
                </button>
              </p>
            </form>
          )}

          {/* ── Register: form ─────────────────────────── */}
          {tab === "register" && regStage === "form" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="First Name"
                  value={regFirstName}
                  onChange={setRegFirstName}
                  placeholder="Jane"
                  required
                />
                <Input
                  label="Last Name"
                  value={regLastName}
                  onChange={setRegLastName}
                  placeholder="Doe"
                  required
                />
              </div>
              <Input
                label="Username"
                value={regUsername}
                onChange={setRegUsername}
                placeholder="jane_dev"
                required
              />
              <Input
                label="Email"
                type="email"
                value={regEmail}
                onChange={setRegEmail}
                placeholder="jane@example.com"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Password"
                  type="password"
                  value={regPassword}
                  onChange={setRegPassword}
                  placeholder="Min 8 chars"
                  required
                />
                <Input
                  label="Confirm"
                  type="password"
                  value={regPasswordConfirm}
                  onChange={setRegPasswordConfirm}
                  placeholder="Repeat"
                  required
                />
              </div>

              {/* LLM Provider */}
              <div>
                <p
                  className="text-[11.5px] font-semibold uppercase tracking-wider mb-2"
                  style={{ color: "var(--text-muted)" }}
                >
                  LLM Provider <span style={{ color: "#ef4444" }}>*</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {LLM_PROVIDERS.map((p) => {
                    const selected = regProvider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setRegProvider(p.id)}
                        className="px-3 py-2.5 rounded-xl text-left transition-all duration-150"
                        style={{
                          background: selected ? "var(--bg-active)" : "var(--bg-hover)",
                          border: selected
                            ? "1.5px solid var(--accent)"
                            : "1.5px solid var(--border)",
                          color: selected ? "var(--text-accent)" : "var(--text-secondary)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12.5px] font-semibold">{p.label}</span>
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <span
                          className="text-[11px] block mt-0.5"
                          style={{ color: selected ? "var(--text-accent)" : "var(--text-muted)" }}
                        >
                          {p.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* API Key */}
              {regProvider !== "ollama" && (
                <Input
                  label={`${LLM_PROVIDERS.find((p) => p.id === regProvider)?.label} API Key *`}
                  type="password"
                  value={regApiKey}
                  onChange={setRegApiKey}
                  placeholder="sk-…"
                  required
                  style={{ fontFamily: "monospace" }}
                />
              )}

              <Input
                label="Model Override (optional)"
                value={regModel}
                onChange={setRegModel}
                placeholder="Leave blank for default"
                style={{ fontFamily: "monospace" }}
              />

              <ErrorBanner msg={error} />
              <SubmitBtn loading={loading}>Create Account →</SubmitBtn>
            </form>
          )}

          {/* ── Register: OTP verify ───────────────────── */}
          {tab === "register" && regStage === "verify" && (
            <form onSubmit={handleVerify} className="space-y-5">
              <div className="text-center animate-fade-up">
                <div
                  className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl"
                  style={{
                    background: "rgba(59,130,246,0.10)",
                    border: "1px solid rgba(59,130,246,0.22)",
                  }}
                >
                  📬
                </div>
                <h3
                  className="text-[16px] font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Check your inbox
                </h3>
                <p className="text-[13px] mt-1.5" style={{ color: "var(--text-secondary)" }}>
                  We sent a 6-digit code to{" "}
                  <span className="font-semibold" style={{ color: "var(--text-accent)" }}>
                    {regEmail}
                  </span>
                </p>
                <p className="text-[11.5px] mt-1" style={{ color: "var(--text-muted)" }}>
                  (Check server console if SMTP isn't configured)
                </p>
              </div>

              {/* OTP input */}
              <div>
                <label
                  className="block text-[11.5px] font-semibold uppercase tracking-wider mb-1.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  Verification Code
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  style={{
                    ...inputBase,
                    textAlign: "center",
                    fontSize: "28px",
                    fontFamily: "monospace",
                    letterSpacing: "0.5em",
                    fontWeight: "700",
                    padding: "12px 14px",
                  }}
                  onFocus={(e) => {
                    (e.target as HTMLElement).style.borderColor = "var(--accent)";
                    (e.target as HTMLElement).style.boxShadow =
                      "0 0 0 3px rgba(217,119,87,0.14)";
                  }}
                  onBlur={(e) => {
                    (e.target as HTMLElement).style.borderColor = "var(--input-border)";
                    (e.target as HTMLElement).style.boxShadow = "none";
                  }}
                />
              </div>

              <ErrorBanner msg={error} />
              <SubmitBtn loading={loading} disabled={otpCode.length !== 6}>
                Verify &amp; Sign In
              </SubmitBtn>

              <div className="flex justify-between text-[12px]" style={{ color: "var(--text-muted)" }}>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="transition-colors"
                  style={{ color: "var(--text-muted)" }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.color = "var(--text-accent)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.color = "var(--text-muted)")
                  }
                >
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={() => { setRegStage("form"); clearError(); setOtpCode(""); }}
                  className="flex items-center gap-1 transition-colors"
                  style={{ color: "var(--text-muted)" }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.color = "var(--text-primary)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.color = "var(--text-muted)")
                  }
                >
                  <ArrowLeft className="w-3 h-3" />
                  Back
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
