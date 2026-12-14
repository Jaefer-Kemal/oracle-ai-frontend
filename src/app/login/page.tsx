"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { API_BASE, isLoggedIn, setToken } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) router.replace("/admin");
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Enter your username and password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
        credentials: "include", // lets the API set the sign-in cookie
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        setError(data.detail || "Wrong username or password.");
        return;
      }
      setToken(data.access_token, data.username, data.expires_in || 3600, data.role || "admin");
      router.replace("/admin");
    } catch {
      setError("The server didn't respond. It may be waking up; try again in a minute.");
    } finally {
      setLoading(false);
    }
  };

  const openDemo = async () => {
    setDemoLoading(true);
    setError("");
    try {
      const data = await api.demoLogin();
      setToken(data.access_token, "Demo visitor", data.expires_in, "viewer");
      router.replace("/admin");
    } catch {
      setError("The demo isn't available right now. Try again in a minute.");
      setDemoLoading(false);
    }
  };

  const field =
    "w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-3 text-on-surface outline-none focus:border-on-surface transition-colors";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <Link href="/" className="text-on-surface-variant hover:text-on-surface underline underline-offset-2">
          Back to Oracle AI
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-on-surface">Sign in to the dashboard</h1>
        <p className="mt-2 text-on-surface-variant">For the team that manages the assistant.</p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="username" className="font-medium text-on-surface">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              className={field}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="font-medium text-on-surface">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-sm text-on-surface-variant hover:text-on-surface underline underline-offset-2"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="password"
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className={field}
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-3.5 py-2.5 text-error">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center rounded-full py-3 disabled:opacity-60">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-10 pt-6 border-t border-outline-variant">
          <h2 className="font-semibold text-on-surface">Just looking?</h2>
          <p className="mt-1 text-on-surface-variant">Open the dashboard with sample data. You can look at everything; changes are turned off.</p>
          <button
            type="button"
            onClick={openDemo}
            disabled={demoLoading}
            className="mt-4 w-full rounded-full border-[1.5px] border-on-surface py-3 font-semibold text-on-surface hover:bg-on-surface hover:text-surface transition-colors disabled:opacity-60"
          >
            {demoLoading ? "Opening…" : "View the read-only demo"}
          </button>
        </div>
      </div>
    </div>
  );
}
