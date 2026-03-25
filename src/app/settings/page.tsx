"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Save, Trash2 } from "lucide-react";

const LLM_PROVIDERS = ["anthropic", "openai", "openrouter", "ollama"] as const;

const PROVIDER_KEY_LABEL: Record<string, string> = {
  anthropic: "Anthropic API Key",
  openai: "OpenAI API Key",
  openrouter: "OpenRouter API Key",
  ollama: "(no key needed)",
};

const PROVIDER_KEY_FIELD: Record<string, string> = {
  anthropic: "anthropic_api_key",
  openai: "openai_api_key",
  openrouter: "openrouter_api_key",
  ollama: "",
};

export default function SettingsPage() {
  const [config, setConfig] = useState<Record<string, string>>({});
  const [provider, setProvider] = useState("openrouter");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getConfig()
      .then((data) => {
        setConfig(data.config ?? {});
        setProvider(data.config?.llm_provider ?? "openrouter");
        setModel(data.config?.llm_model ?? "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const updates: Record<string, string> = { llm_provider: provider, llm_model: model };
      const keyField = PROVIDER_KEY_FIELD[provider];
      if (keyField && apiKey) {
        updates[keyField] = apiKey;
      }
      await api.updateConfig(updates);
      setMessage("Settings saved.");
      setApiKey(""); // clear after save for security
    } catch (err: any) {
      setMessage(err?.message ?? "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-400 text-sm">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-white mb-1">LLM Settings</h1>
      <p className="text-gray-400 text-sm mb-8">
        Configure your AI provider. Settings are stored per-user and never shared.
      </p>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Provider */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
            LLM Provider
          </label>
          <div className="grid grid-cols-2 gap-2">
            {LLM_PROVIDERS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProvider(p)}
                className={`px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  provider === p
                    ? "border-yourx-primary bg-yourx-primary/10 text-yourx-primary"
                    : "border-yourx-border bg-yourx-surface text-gray-400 hover:text-white hover:border-gray-500"
                }`}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
          {provider === "openrouter" && (
            <p className="text-xs text-gray-500 mt-1.5">
              Free tier available — get a key at openrouter.ai
            </p>
          )}
          {provider === "ollama" && (
            <p className="text-xs text-gray-500 mt-1.5">
              Local / free — requires Ollama running at localhost:11434
            </p>
          )}
        </div>

        {/* API Key */}
        {PROVIDER_KEY_FIELD[provider] && (
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
              {PROVIDER_KEY_LABEL[provider]}
            </label>
            {config[PROVIDER_KEY_FIELD[provider]] && (
              <p className="text-xs text-gray-500 mb-1.5">
                Current: <span className="font-mono">{config[PROVIDER_KEY_FIELD[provider]]}</span>
              </p>
            )}
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter new key to update..."
              className="w-full bg-yourx-dark border border-yourx-border rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-yourx-primary transition-colors font-mono"
            />
          </div>
        )}

        {/* Model override */}
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">
            Model Override <span className="text-gray-600 normal-case font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Leave blank for provider default"
            className="w-full bg-yourx-dark border border-yourx-border rounded-lg px-4 py-3 text-white placeholder-gray-600 text-sm focus:outline-none focus:border-yourx-primary transition-colors font-mono"
          />
          <p className="text-xs text-gray-600 mt-1">
            e.g. claude-sonnet-4-6 · gpt-4o · mistralai/mistral-7b-instruct · llama3
          </p>
        </div>

        {message && (
          <p className={`text-sm ${message.includes("saved") ? "text-green-400" : "text-red-400"}`}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-yourx-primary text-black font-semibold px-6 py-3 rounded-lg text-sm hover:bg-yourx-primary/90 transition-colors disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
