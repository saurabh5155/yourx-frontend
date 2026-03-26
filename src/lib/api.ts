const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// Token management
// ---------------------------------------------------------------------------

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("yourx_auth_token");
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function handleResponse(res: Response) {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body?.detail ?? detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

export const api = {
  // ------ Auth ---------------------------------------------------------------

  async register(payload: {
    email: string;
    username: string;
    first_name: string;
    last_name: string;
    password: string;
    llm_provider: string;
    llm_api_key?: string;
    llm_model?: string;
  }) {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async verifyEmail(email: string, code: string) {
    const res = await fetch(`${API_BASE}/api/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
    });
    return handleResponse(res);
  },

  async resendOtp(email: string) {
    const res = await fetch(`${API_BASE}/api/auth/resend-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return handleResponse(res);
  },

  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/api/auth/me`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async logout() {
    const res = await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  // ------ User Config -------------------------------------------------------

  async getConfig() {
    const res = await fetch(`${API_BASE}/api/user/config/`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async updateConfig(config: Record<string, string>) {
    const res = await fetch(`${API_BASE}/api/user/config/`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ config }),
    });
    return handleResponse(res);
  },

  async deleteConfigKey(key: string) {
    const res = await fetch(`${API_BASE}/api/user/config/${key}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  // ------ Agent (non-streaming) ---------------------------------------------

  async chat(message: string, sessionId = "") {
    const res = await fetch(`${API_BASE}/api/agent/chat`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, session_id: sessionId, client_type: "browser" }),
    });
    return handleResponse(res);
  },

  // ------ Agent SSE streaming -----------------------------------------------

  /**
   * Stream agent response using Server-Sent Events over fetch.
   * Calls onEvent(data) for each parsed SSE event.
   * Resolves when the stream ends (type === "done") or on error.
   */
  async streamChat(
    message: string,
    sessionId: string,
    onEvent: (data: Record<string, unknown>) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/api/agent/chat-stream`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ message, session_id: sessionId, client_type: "browser" }),
      signal,
    });

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail = body?.detail ?? detail;
      } catch {}
      throw new Error(detail);
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          onEvent(JSON.parse(jsonStr));
        } catch {}
      }
    }

    // Flush any remaining buffer
    if (buffer.trim().startsWith("data:")) {
      const jsonStr = buffer.trim().slice(5).trim();
      if (jsonStr) {
        try { onEvent(JSON.parse(jsonStr)); } catch {}
      }
    }
  },

  // ------ Permissions -------------------------------------------------------

  async getPermissions(clientType?: "browser" | "cli") {
    const query = clientType ? `?client_type=${clientType}` : "";
    const res = await fetch(`${API_BASE}/api/permissions/${query}`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async updatePermissions(permissions: Record<string, string>) {
    const res = await fetch(`${API_BASE}/api/permissions/`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ permissions }),
    });
    return handleResponse(res);
  },

  async resetPermission(toolName: string) {
    const res = await fetch(`${API_BASE}/api/permissions/${toolName}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async approveToolRequest(requestId: string) {
    const res = await fetch(`${API_BASE}/api/permissions/approve/${requestId}`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async denyToolRequest(requestId: string) {
    const res = await fetch(`${API_BASE}/api/permissions/deny/${requestId}`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  // ------ Connectors --------------------------------------------------------

  async getConnectors() {
    const res = await fetch(`${API_BASE}/api/connectors/`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getGitHubConnector() {
    const res = await fetch(`${API_BASE}/api/connectors/github`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getGitHubOAuthStart() {
    const res = await fetch(`${API_BASE}/api/connectors/github/oauth/start`, {
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async connectGitHub(token: string) {
    const res = await fetch(`${API_BASE}/api/connectors/github`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ token }),
    });
    return handleResponse(res);
  },

  async disconnectGitHub() {
    const res = await fetch(`${API_BASE}/api/connectors/github`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async getNotionConnector() {
    const res = await fetch(`${API_BASE}/api/connectors/notion`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getNotionOAuthStart() {
    const res = await fetch(`${API_BASE}/api/connectors/notion/oauth/start`, {
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  async disconnectNotion() {
    const res = await fetch(`${API_BASE}/api/connectors/notion`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    return handleResponse(res);
  },

  // ------ Memory ------------------------------------------------------------

  async getSessions() {
    const res = await fetch(`${API_BASE}/api/memory/sessions`, { headers: authHeaders() });
    return handleResponse(res);
  },

  async getMemory(sessionId: string) {
    const res = await fetch(`${API_BASE}/api/memory/${sessionId}`, { headers: authHeaders() });
    return handleResponse(res);
  },

  // ------ CLI browser login -------------------------------------------------

  /**
   * Called by the /auth/cli-login page after the user clicks "Authorize CLI".
   * Requires a valid auth token (user must already be logged in).
   * Associates the user's session token with the CLI's pending state.
   */
  async cliComplete(state: string) {
    const res = await fetch(`${API_BASE}/api/auth/cli-complete`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ state }),
    });
    return handleResponse(res);
  },

  // ------ Health ------------------------------------------------------------

  async health() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      return res.json();
    } catch {
      return null;
    }
  },
};
