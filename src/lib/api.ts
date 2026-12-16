import { API_BASE, getToken, isReadOnly } from "@/lib/auth";

/** Thrown instead of calling the API when the dashboard is in read-only demo mode. */
export const READ_ONLY_MESSAGE = "This is a read-only demo. Changes are turned off.";

function guardWrite() {
  if (typeof window !== "undefined" && isReadOnly()) {
    throw new Error(READ_ONLY_MESSAGE);
  }
}

function authH(): Record<string, string> {
  const t = typeof window !== "undefined" ? getToken() : null;
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export const api = {
  // General
  async getGreeting() {
    const res = await fetch(`${API_BASE}/config/greeting`);
    return res.json();
  },

  async getSuggestions() {
    const res = await fetch(`${API_BASE}/config/suggestions`);
    return res.json();
  },

  // Sessions & Chat
  async getSessions(internal_only = false, scope = "all", sort = "newest", page = 1, page_size = 20, search?: string) {
    const params = new URLSearchParams({ internal_only: String(internal_only), scope, sort, page: String(page), page_size: String(page_size) });
    if (search) params.append("search", search);
    const res = await fetch(`${API_BASE}/sessions?${params}`, { headers: authH() });
    return res.json();
  },

  async getSessionHistory(sessionId: string, isPublic = false) {
    const url = isPublic ? `${API_BASE}/public/sessions/${sessionId}/history` : `${API_BASE}/sessions/${sessionId}`;
    const res = await fetch(url, { headers: isPublic ? {} : authH() });
    return res.json();
  },

  async deleteSession(sessionId: string) {
    guardWrite();
    const res = await fetch(`${API_BASE}/sessions/${sessionId}`, { method: "DELETE", headers: authH() });
    return res.json();
  },

  async bulkDeleteSessions(ids: string[]) {
    guardWrite();
    const res = await fetch(`${API_BASE}/sessions/bulk-delete`, {
      method: "POST", headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ ids }),
    });
    return res.json();
  },

  async query(input: string, sessionId?: string, isInternal = false, history?: {q: string, a: string}[]) {
    const res = await fetch(`${API_BASE}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ input, session_id: sessionId, is_internal: isInternal }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: true, answer: data.detail || "The assistant couldn't answer just now. Please try again.", follow_ups: [], sources: [] };
    }
    return data;
  },

  // Ingestion
  async ingestFile(file: File, category = "General") {
    guardWrite();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("category", category);
    const res = await fetch(`${API_BASE}/ingest`, { method: "POST", headers: authH(), body: formData });
    return res.json();
  },

  async ingestManual(title: string, question: string, answer: string, category = "Manual Entry") {
    guardWrite();
    const res = await fetch(`${API_BASE}/ingest/manual`, {
      method: "POST", headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ title, question, answer, category }),
    });
    return res.json();
  },

  // Admin Documents
  async getDocuments(search?: string, sourceType?: string, page = 1, page_size = 15) {
    const params = new URLSearchParams({ page: String(page), page_size: String(page_size) });
    if (search) params.append("search", search);
    if (sourceType) params.append("source_type", sourceType);
    const res = await fetch(`${API_BASE}/admin/documents?${params}`, { headers: authH() });
    return res.json();
  },

  async deleteDocument(id: number) {
    guardWrite();
    const res = await fetch(`${API_BASE}/documents/${id}`, { method: "DELETE", headers: authH() });
    return res.json();
  },

  async bulkDeleteDocuments(ids: number[]) {
    guardWrite();
    const res = await fetch(`${API_BASE}/documents/bulk-delete`, {
      method: "POST", headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ ids }),
    });
    return res.json();
  },

  // Trash
  async getTrash(search?: string, page = 1, page_size = 15, type?: string) {
    const params = new URLSearchParams({ page: String(page), page_size: String(page_size) });
    if (search) params.append("search", search);
    if (type) params.append("source_type", type);
    const res = await fetch(`${API_BASE}/admin/trash?${params}`, { headers: authH() });
    return res.json();
  },

  async restoreDocument(id: number) {
    guardWrite();
    const res = await fetch(`${API_BASE}/admin/restore/${id}`, { method: "POST", headers: authH() });
    return res.json();
  },

  async permanentDelete(id: number) {
    guardWrite();
    const res = await fetch(`${API_BASE}/admin/permanent/${id}`, { method: "DELETE", headers: authH() });
    return res.json();
  },

  // Config
  async getConfig() {
    const res = await fetch(`${API_BASE}/admin/config`, { headers: authH() });
    return res.json();
  },

  async updateConfig(payload: any) {
    guardWrite();
    const res = await fetch(`${API_BASE}/admin/config`, {
      method: "POST", headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  async getStats() {
    const res = await fetch(`${API_BASE}/admin/dashboard`, { headers: authH() });
    return res.json();
  },

  async checkSynergy(title: string, question: string, answer: string) {
    guardWrite();
    const res = await fetch(`${API_BASE}/ingest/check`, {
      method: "POST", headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ title, question, answer }),
    });
    return res.json();
  },

  // Auth
  async demoLogin() {
    const res = await fetch(`${API_BASE}/auth/demo`, { method: "POST" });
    if (!res.ok) throw new Error("The demo is not available right now.");
    return res.json();
  },

  async login(username: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: authH() });
    return res.json();
  },
  
  async changePassword(currentPassword: string, newPassword: string) {
    guardWrite();
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authH() },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    return res.json();
  },
};
