const TOKEN_KEY = "oracle_token";
const USER_KEY = "oracle_user";
const EXPIRY_KEY = "oracle_token_exp";
const ROLE_KEY = "oracle_role";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export type Role = "admin" | "viewer";

export function setToken(token: string, username: string, expiresIn: number = 3600, role: Role = "admin"): void {
  sessionStorage.setItem(ROLE_KEY, role);
  // Store access token in sessionStorage (tab-scoped, not persistent across tabs)
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, username);
  // Record expiry time
  sessionStorage.setItem(EXPIRY_KEY, String(Date.now() + expiresIn * 1000));
  // Set cookie for middleware
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `oracle_token=${token}; path=/; max-age=${expiresIn}; SameSite=Lax${secure}`;
}

export function getRole(): Role {
  if (typeof window === "undefined") return "viewer";
  return (sessionStorage.getItem(ROLE_KEY) as Role) || "admin";
}

/** True for the public demo: the dashboard is visible but nothing can be changed. */
export function isReadOnly(): boolean {
  return getRole() === "viewer";
}

export function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "A";
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : clean.slice(0, 2)).toUpperCase();
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(EXPIRY_KEY);
  sessionStorage.removeItem(ROLE_KEY);
  
  // Clean up legacy localStorage if still present
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  // Remove cookie to trigger middleware redirect
  document.cookie = "oracle_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
}

export function getUsername(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(USER_KEY);
}

export function getTokenExpiry(): number {
  const exp = sessionStorage.getItem(EXPIRY_KEY);
  return exp ? parseInt(exp) : 0;
}

export function isTokenExpiringSoon(): boolean {
  // Returns true if token expires within 5 minutes
  return getTokenExpiry() - Date.now() < 5 * 60 * 1000;
}

export function isLoggedIn(): boolean {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Auto-refresh: call this at app startup and on focus
export async function tryRefreshToken(): Promise<boolean> {
  try {
    // The demo has no refresh token; it simply ends after an hour.
    if (isReadOnly()) return false;
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include", // sends httpOnly cookie automatically
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.access_token) {
      const username = getUsername() || "admin";
      setToken(data.access_token, username, data.expires_in, data.role || "admin");
      return true;
    }
  } catch {}
  return false;
}


// Notifications
export interface Notification {
  id: string;
  message: string;
  type: "success" | "info" | "warning" | "error";
  time: string;
  read: boolean;
}
export function getNotifications(): Notification[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem("oracle_notifications") || "[]"); }
  catch { return []; }
}
export function addNotification(msg: string, type: Notification["type"] = "info"): void {
  const notifs = getNotifications();
  const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  notifs.unshift({ id, message: msg, type, time: new Date().toISOString(), read: false });
  localStorage.setItem("oracle_notifications", JSON.stringify(notifs.slice(0, 20)));
}
export function markAllRead(): void {
  // User requested "remove it" when marking all as read
  localStorage.setItem("oracle_notifications", "[]");
}

/**
 * Cleanup legacy storage on app startup to ensure no leaked PII/Secrets remain on disk
 */
export function performLegacyCleanup(): void {
  if (typeof window === "undefined") return;
  const legacyKeys = [TOKEN_KEY, USER_KEY, EXPIRY_KEY, "oracle_guest_messages", "oracle_guest_session", "oracle_avatar"];
  legacyKeys.forEach(k => {
    // Only remove if we find them in localStorage specifically
    if (localStorage.getItem(k)) {
      localStorage.removeItem(k);
    }
  });
}
