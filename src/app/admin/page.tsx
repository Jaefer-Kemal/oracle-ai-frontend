"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import { Button, EmptyState, Icon, KindTag, Pagination, Panel, SearchInput, Segmented, cell, formatDate, formatDateTime, inputClass, tableHead } from "@/components/admin/ui";
import { api, READ_ONLY_MESSAGE } from "@/lib/api";
import { isLoggedIn, clearToken, addNotification, tryRefreshToken, isReadOnly, getToken, API_BASE } from "@/lib/auth";

/** Message to show when an action fails. Read-only demo visitors get a clear explanation. */
function failureText(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message === READ_ONLY_MESSAGE ? READ_ONLY_MESSAGE : err.message;
  }
  return fallback;
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "overview";
  const [readOnly, setReadOnly] = useState(false);
  useEffect(() => setReadOnly(isReadOnly()), []);

  useEffect(() => {
    if (!isLoggedIn()) {
      // Try to refresh - if refresh token (httpOnly cookie) is valid, we get a new access token
      tryRefreshToken().then((ok) => {
        if (!ok) {
          // A leftover cookie without a token in this tab would otherwise show an empty dashboard.
          clearToken();
          router.replace("/login");
        }
      });
    }
  }, []);

  const [stats, setStats] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [trash, setTrash] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Audit Trace State
  const [selectedSession, setSelectedSession] = useState<any | null>(null);
  const [sessionDetail, setSessionDetail] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeMsgIndex, setActiveMsgIndex] = useState(0);

  // Repository filters + bulk select
  const [repoSearch, setRepoSearch] = useState("");
  const [repoType, setRepoType] = useState<"all" | "file" | "manual">("all");
  const [repoPage, setRepoPage] = useState(1);
  const [repoTotal, setRepoTotal] = useState(0);
  const [selectedDocs, setSelectedDocs] = useState<Set<number>>(new Set());

  // Trash Filters + bulk select
  const [trashFilter, setTrashFilter] = useState("");
  const [trashType, setTrashType] = useState<"all" | "file" | "manual">("all");
  const [trashPage, setTrashPage] = useState(1);
  const [trashTotal, setTrashTotal] = useState(0);
  const [selectedTrash, setSelectedTrash] = useState<Set<number>>(new Set());

  const PAGE_SIZE = 15;

  // Suggestion inputs (config tab)
  const [suggestionInputs, setSuggestionInputs] = useState<string[]>([]);

  // Upload progress
  const [uploadProgress, setUploadProgress] = useState(0);

  // Config Workflow State
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState("");
  const [confirmConfig, setConfirmConfig] = useState<any | null>(null);

  // Ingestion State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualQ, setManualQ] = useState("");
  const [manualA, setManualA] = useState("");
  const [synergy, setSynergy] = useState<any[]>([]);
  const [checking, setChecking] = useState(false);

  // Action Workflow State
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [bulkAction, setBulkAction] = useState<{
    type: 'archive-docs' | 'restore-docs' | 'destroy-docs' | 'delete-sessions';
    ids: (string | number)[];
    label: string;
    confirmLabel: string;
    loadingLabel: string;
  } | null>(null);

  // Ingest toast state: { type: 'success'|'skipped'|'restored'|'error', message: string }
  const [ingestToast, setIngestToast] = useState<{ type: 'success'|'skipped'|'restored'|'error'; message: string } | null>(null);

  useEffect(() => {
    refreshData();
    if (tab !== "audit") {
      setSelectedSession(null);
      setSessionDetail([]);
    }
  }, [tab]);

  const refreshData = async () => {
    setLoading(true);
    try {
      const [sData, cData] = await Promise.all([
        api.getStats(),
        api.getConfig()
      ]);
      setStats(sData);
      setConfig(cData);
      

      // Populate suggestion inputs from saved config
      try {
        const savedSuggestions = JSON.parse(cData.suggested_questions || "[]");
        setSuggestionInputs(Array.isArray(savedSuggestions) ? savedSuggestions : []);
      } catch { setSuggestionInputs([]); }
    } catch (e) {
      console.error("Failed to load admin data", e);
    } finally {
      setLoading(false);
    }
  };

  // --- Consistently Managed AI & Identity States ---
  const [aiSaving, setAiSaving] = useState(false);

  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [identitySaving, setIdentitySaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiSaving(true);
    try {
      const form = e.currentTarget as HTMLFormElement;
      const greeting = (form.querySelector("[name=greeting]") as HTMLTextAreaElement)?.value;
      const fallback = (form.querySelector("[name=fallback]") as HTMLTextAreaElement)?.value;
      const threshold = (form.querySelector("[name=threshold]") as HTMLInputElement)?.value;

      await api.updateConfig({
        greeting_message: greeting,
        fallback_message: fallback,
        similarity_threshold: threshold,
      });
      addNotification("Assistant settings saved", "success");
      refreshData();
    } catch (err) {
      addNotification(failureText(err, "The settings could not be saved."), "error");
    } finally {
      setAiSaving(false);
    }
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIdentitySaving(true);

    if (!currentPass || !newPass) {
      setError("Enter your current password and a new one.");
      setIdentitySaving(false);
      return;
    }
    if (newPass.length < 10) {
      setError("The new password needs at least 10 characters.");
      setIdentitySaving(false);
      return;
    }
    if (newPass !== confirmPass) {
      setError("The new passwords don't match.");
      setIdentitySaving(false);
      return;
    }

    try {
      const res = await api.changePassword(currentPass, newPass);
      if (res.status !== "success") {
        setError(res.detail || "The password could not be changed.");
        return;
      }
      setSuccess("Password changed.");
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
    } catch (err) {
      setError(failureText(err, "The password could not be changed."));
    } finally {
      setIdentitySaving(false);
    }
  };

  // Audit Flow Logic
  const [auditFilter, setAuditFilter] = useState("");
  const [auditScope, setAuditScope] = useState<"all" | "admin" | "public">("all");
  const [auditSort, setAuditSort] = useState<"newest" | "oldest">("newest");
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [selectedAudit, setSelectedAudit] = useState<Set<string>>(new Set());
  const AUDIT_PAGE_SIZE = 15;

  const loadAuditSessions = async (page = 1, scope = auditScope, sort = auditSort, search = auditFilter) => {
    try {
      const res = await api.getSessions(false, scope, sort, page, AUDIT_PAGE_SIZE, search);
      setSessions(res.items || []);
      setAuditTotal(res.total || 0);
      setAuditPage(page);
    } catch (e) {
      console.error("Failed to load sessions", e);
    }
  };

  const loadDocuments = async (page = 1, search = repoSearch, type = repoType) => {
    try {
      const res = await api.getDocuments(search, type === "all" ? undefined : type, page, PAGE_SIZE);
      setDocuments(res.items || []);
      setRepoTotal(res.total || 0);
      setRepoPage(page);
    } catch (e) {
      console.error("Failed to load documents", e);
    }
  };

  const loadTrash = async (page = 1, search = trashFilter, type = trashType) => {
    try {
      const res = await api.getTrash(search, page, PAGE_SIZE, type === "all" ? undefined : type);
      setTrash(res.items || []);
      setTrashTotal(res.total || 0);
      setTrashPage(page);
    } catch (e) {
      console.error("Failed to load trash", e);
    }
  };

  // Immediate Audit Loading (toggles)
  useEffect(() => { loadAuditSessions(1, auditScope, auditSort, auditFilter); }, [auditScope, auditSort]);

  // Debounced Audit Loading (search)
  useEffect(() => {
    const timer = setTimeout(() => loadAuditSessions(1, auditScope, auditSort, auditFilter), 300);
    return () => clearTimeout(timer);
  }, [auditFilter]);

  // Debounced Repository Loading
  useEffect(() => {
    const timer = setTimeout(() => loadDocuments(1, repoSearch, repoType), 300);
    return () => clearTimeout(timer);
  }, [repoSearch, repoType]);

  // Debounced Trash Loading
  useEffect(() => {
    const timer = setTimeout(() => loadTrash(1, trashFilter, trashType), 300);
    return () => clearTimeout(timer);
  }, [trashFilter, trashType]);

  const openAuditTrace = async (sess: any) => {
    setLoadingDetail(true);
    setSelectedSession(sess);
    setActiveMsgIndex(0);
    try {
      const res = await api.getSessionHistory(sess.id);
      setSessionDetail(res);
      if (res.length > 0) setActiveMsgIndex(res.length - 1);
    } catch (e) {
      console.error("Failed to fetch session detail", e);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) return;
    if (readOnly) {
      setIngestToast({ type: "error", message: READ_ONLY_MESSAGE });
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    setIngestToast(null);
    try {
      const result = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("category", "General");
        xhr.open("POST", `${API_BASE}/ingest`);
        const token = getToken();
        if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          let body: any = {};
          try { body = JSON.parse(xhr.responseText); } catch {}
          if (xhr.status >= 400) reject(new Error(body.detail || "The upload failed."));
          else resolve(body);
        };
        xhr.onerror = () => reject(new Error("Upload failed"));
        xhr.send(formData);
      });

      const status = result.status || "success";
      if (status === "skipped") {
        setIngestToast({ type: "skipped", message: result.message });
        addNotification(result.message, "warning");
      } else if (status === "restored") {
        setIngestToast({ type: "restored", message: result.message });
        addNotification(result.message, "success");
      } else {
        setIngestToast({ type: "success", message: result.message });
        addNotification(result.message, "success");
      }
      setSelectedFile(null);
      setUploadProgress(0);
      refreshData();
    } catch (e) {
      const message = failureText(e, "The upload failed. Check the file and try again.");
      setIngestToast({ type: "error", message });
      addNotification(message, "warning");
    } finally {
      setUploading(false);
    }
  };

  const handleManualIngest = async () => {
    if (!manualA) return;
    setIngestToast(null);
    let res: any;
    try {
      res = await api.ingestManual(manualTitle || "Manual entry", manualQ || manualTitle || "Question", manualA);
    } catch (e) {
      setIngestToast({ type: "error", message: failureText(e, "The entry could not be added.") });
      return;
    }
    if (res.detail) {
      setIngestToast({ type: "error", message: typeof res.detail === "string" ? res.detail : "Some fields are missing." });
      return;
    }
    const status = res.status || "success";
    if (status === "skipped") {
      setIngestToast({ type: "skipped", message: res.message || "An identical entry already exists." });
      addNotification("This entry is already in the knowledge base", "warning");
    } else if (status === "restored") {
      setIngestToast({ type: "restored", message: res.message || "Entry restored from trash." });
      addNotification("Entry restored from trash", "success");
    } else {
      setIngestToast({ type: "success", message: res.message || "Entry added successfully." });
      addNotification(`Added '${manualTitle || manualQ || "entry"}'`, "success");
    }
    if (status !== "skipped") {
      setManualTitle("");
      setManualQ("");
      setManualA("");
      setSynergy([]);
    }
    refreshData();
  };

  const handleSoftDelete = async (id: number) => {
    setActionLoading(true);
    try {
      await api.deleteDocument(id);
      addNotification("Document moved to trash", "success");
      setDeleteId(null);
      await loadDocuments(repoPage, repoSearch, repoType);
      await refreshData();
    } catch (e) {
      addNotification(failureText(e, "The document could not be moved to the trash."), "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction) return;
    setActionLoading(true);
    try {
      const { type, ids } = bulkAction;
      if (type === 'archive-docs') {
        await api.bulkDeleteDocuments(ids as number[]);
        addNotification(`${ids.length} documents archived`, "success");
        setSelectedDocs(new Set());
      } else if (type === 'delete-sessions') {
        await api.bulkDeleteSessions(ids as string[]);
        addNotification(`${ids.length} sessions deleted`, "success");
        setSelectedAudit(new Set());
      } else if (type === 'restore-docs') {
        for (const id of ids) await api.restoreDocument(id as number);
        addNotification(`${ids.length} documents restored`, "success");
        setSelectedTrash(new Set());
      } else if (type === 'destroy-docs') {
        for (const id of ids) await api.permanentDelete(id as number);
        addNotification(`${ids.length} documents deleted for good`, "warning");
        setSelectedTrash(new Set());
      }
      
      // Close and refresh
      setBulkAction(null);
      await refreshData();
      if (tab === "docs") await loadDocuments(repoPage, repoSearch, repoType);
      if (tab === "audit") await loadAuditSessions(auditPage, auditScope, auditSort);
      if (tab === "trash") await loadTrash(trashPage, trashFilter, trashType);
    } catch (e) {
      addNotification(failureText(e, "That action could not be completed."), "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfigSave = async () => {
    if (!confirmConfig) return;
    try {
      await api.updateConfig({ [confirmConfig.key]: confirmConfig.value });
      setConfirmConfig(null);
      setEditingKey(null);
      refreshData();
    } catch (e) {
      addNotification(failureText(e, "The setting could not be saved."), "error");
    }
  };

  const filteredAudit = sessions.filter(s =>
    s.title?.toLowerCase().includes(auditFilter.toLowerCase()) ||
    s.id?.toLowerCase().includes(auditFilter.toLowerCase())
  );

  const filteredTrash = trash.filter(t => {
    const matchSearch = !trashFilter || t.filename?.toLowerCase().includes(trashFilter.toLowerCase());
    const matchType = trashType === "all" || t.source_type === trashType;
    return matchSearch && matchType;
  });


  const pageInfo: Record<string, { title: string; description: string }> = {
    overview: { title: "Overview", description: "What the assistant knows and what people are asking it." },
    docs: { title: "Documents", description: "Every file and typed answer the assistant can quote from." },
    ingest: { title: "Add knowledge", description: "Upload a file or type an answer. The assistant can use it right away." },
    audit: { title: "Conversations", description: "Questions from website visitors and from your own test chats." },
    trash: { title: "Trash", description: "Removed documents stay here until you restore or delete them for good." },
    config: { title: "Settings", description: "How the assistant greets people, how strictly it matches, and your account." },
  };
  const info = pageInfo[tab] || pageInfo.overview;
  const latestQuestions = sessions.slice(0, 6);

  const toggleIn = <T,>(set: Set<T>, id: T, on: boolean) => {
    const next = new Set(set);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  };

  const ingestNotice = ingestToast && (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
        ingestToast.type === "error"
          ? "border-error/40 bg-error/5 text-error"
          : ingestToast.type === "skipped"
          ? "border-tertiary/40 bg-tertiary-container/50 text-tertiary"
          : "border-secondary/40 bg-secondary-container/60 text-on-secondary-container"
      }`}
    >
      <Icon name={ingestToast.type === "error" ? "error" : ingestToast.type === "skipped" ? "content_copy" : "check_circle"} className="mt-0.5 text-[18px]" />
      <p className="flex-1">{ingestToast.message}</p>
      <button type="button" onClick={() => setIngestToast(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
        <Icon name="close" className="text-[18px]" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-background">
      <TopBar />
      <Sidebar />
      <main className="oracle-main-content mt-16 flex h-[calc(100vh-4rem)] flex-col overflow-y-auto bg-background custom-scrollbar">
        {readOnly && (
          <div role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-outline-variant bg-primary-container px-6 py-2.5 text-sm text-on-primary-container lg:px-10">
            <Icon name="visibility" className="text-[18px]" />
            <p>
              <strong className="font-semibold">Read-only demo.</strong> Example Trading PLC is a fictional company. You can open
              everything; uploads, deletions and settings changes are turned off.
            </p>
          </div>
        )}

        {!selectedSession && (
          <div className="mx-auto w-full max-w-6xl space-y-8 px-6 pb-24 pt-8 lg:px-10">
            <header className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-[-0.02em] text-on-surface">{info.title}</h1>
                <p className="mt-1 text-on-surface-variant">{info.description}</p>
              </div>
              {(tab === "overview" || tab === "docs") && (
                <Button variant="primary" icon="note_add" onClick={() => router.push("/admin?tab=ingest")}>
                  Add knowledge
                </Button>
              )}
              {loading && <p className="sr-only" role="status">Loading</p>}
            </header>

            {/* ---------------- Overview ---------------- */}
            {tab === "overview" && (
              <div className="space-y-8">
                <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest sm:grid-cols-4">
                  {[
                    { label: "Documents", value: stats?.total_documents ?? 0, href: "/admin?tab=docs" },
                    { label: "Searchable passages", value: stats?.total_vector_chunks ?? 0, href: "/admin?tab=docs" },
                    { label: "Questions answered", value: stats?.total_chats_handled ?? 0, href: "/admin?tab=audit" },
                    { label: "In the trash", value: trashTotal, href: "/admin?tab=trash" },
                  ].map((m, i) => (
                    <a
                      key={m.label}
                      href={m.href}
                      className={`block px-5 py-4 hover:bg-surface-container-low ${i > 0 ? "border-l border-outline-variant" : ""} ${i === 2 ? "max-sm:border-l-0 max-sm:border-t" : ""} ${i === 3 ? "max-sm:border-t" : ""}`}
                    >
                      <dt className="text-sm text-on-surface-variant">{m.label}</dt>
                      <dd className="mt-1 text-2xl font-semibold tabular-nums text-on-surface">{loading ? "–" : m.value}</dd>
                    </a>
                  ))}
                </dl>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                  <Panel
                    className="lg:col-span-3"
                    title="Latest conversations"
                    description="Open one to see the answer and the passages it came from."
                    actions={<a href="/admin?tab=audit" className="text-sm font-semibold text-primary hover:underline underline-offset-4">All conversations</a>}
                  >
                    {latestQuestions.length === 0 ? (
                      <EmptyState icon="forum" title="No conversations yet">
                        When visitors ask questions on your website, they appear here.
                      </EmptyState>
                    ) : (
                      <ul className="divide-y divide-outline-variant">
                        {latestQuestions.map((s: any) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              onClick={() => openAuditTrace(s)}
                              className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-surface-container-low"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-on-surface">{s.title}</span>
                                <span className="text-sm text-on-surface-variant">
                                  {s.is_internal ? "Test chat" : "Website visitor"}, {formatDateTime(s.updated_at)}
                                </span>
                              </span>
                              <Icon name="chevron_right" className="text-[20px] text-on-surface-variant" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>

                  <Panel
                    className="lg:col-span-2"
                    title="Knowledge"
                    description="The newest documents."
                    actions={<a href="/admin?tab=docs" className="text-sm font-semibold text-primary hover:underline underline-offset-4">All documents</a>}
                  >
                    {documents.length === 0 ? (
                      <EmptyState icon="description" title="No documents yet">
                        Add a price list, a policy or an FAQ so the assistant has something to answer from.
                      </EmptyState>
                    ) : (
                      <ul className="divide-y divide-outline-variant">
                        {documents.slice(0, 6).map((d: any) => (
                          <li key={d.id} className="flex items-center gap-3 px-5 py-3">
                            <KindTag doc={d} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-on-surface">{d.filename}</span>
                              <span className="text-sm text-on-surface-variant">{d.category}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Panel>
                </div>
              </div>
            )}

            {/* ---------------- Documents ---------------- */}
            {tab === "docs" && (
              <Panel>
                <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant px-5 py-4">
                  <SearchInput value={repoSearch} onChange={setRepoSearch} placeholder="Search by file name" />
                  <Segmented
                    label="Show"
                    value={repoType}
                    onChange={setRepoType}
                    options={[
                      { value: "all", label: "All" },
                      { value: "file", label: "Files" },
                      { value: "manual", label: "Typed answers" },
                    ]}
                  />
                  <span className="text-sm text-on-surface-variant tabular-nums">
                    {repoTotal} {repoTotal === 1 ? "document" : "documents"}
                  </span>
                </div>

                {selectedDocs.size > 0 && (
                  <div className="flex items-center gap-3 border-b border-outline-variant bg-surface-container-low px-5 py-2.5 text-sm">
                    <span className="font-semibold text-on-surface">{selectedDocs.size} selected</span>
                    <Button
                      variant="danger"
                      icon="delete"
                      onClick={() =>
                        setBulkAction({
                          type: "archive-docs",
                          ids: Array.from(selectedDocs) as number[],
                          label: `Move ${selectedDocs.size} ${selectedDocs.size === 1 ? "document" : "documents"} to the trash? The assistant stops using them, and you can restore them later.`,
                          confirmLabel: "Move to trash",
                          loadingLabel: "Moving…",
                        })
                      }
                    >
                      Move to trash
                    </Button>
                    <Button variant="quiet" className="ml-auto" onClick={() => setSelectedDocs(new Set())}>
                      Clear selection
                    </Button>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className={tableHead}>
                      <tr>
                        <th className={`${cell} w-10`}>
                          <input
                            type="checkbox"
                            aria-label="Select all documents on this page"
                            checked={documents.length > 0 && documents.every((d: any) => selectedDocs.has(d.id))}
                            onChange={(e) => setSelectedDocs(e.target.checked ? new Set(documents.map((d: any) => d.id)) : new Set())}
                          />
                        </th>
                        <th className={cell}>Name</th>
                        <th className={cell}>Type</th>
                        <th className={`${cell} max-md:hidden`}>Category</th>
                        <th className={`${cell} max-md:hidden`}>Added</th>
                        <th className={`${cell} text-right`}>
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {documents.length === 0 ? (
                        <tr>
                          <td colSpan={6}>
                            <EmptyState icon="search_off" title={repoSearch || repoType !== "all" ? "No documents match" : "No documents yet"}>
                              {repoSearch || repoType !== "all" ? "Try another name or show all documents." : "Add a file or a typed answer to get started."}
                            </EmptyState>
                          </td>
                        </tr>
                      ) : (
                        documents.map((doc: any) => (
                          <tr key={doc.id} className={selectedDocs.has(doc.id) ? "bg-primary-container/40" : "hover:bg-surface-container-low"}>
                            <td className={cell}>
                              <input
                                type="checkbox"
                                aria-label={`Select ${doc.filename}`}
                                checked={selectedDocs.has(doc.id)}
                                onChange={(e) => setSelectedDocs(toggleIn(selectedDocs, doc.id, e.target.checked))}
                              />
                            </td>
                            <td className={`${cell} max-w-[320px]`}>
                              <span className="block truncate font-medium text-on-surface">{doc.filename}</span>
                            </td>
                            <td className={cell}>
                              <KindTag doc={doc} />
                            </td>
                            <td className={`${cell} text-on-surface-variant max-md:hidden`}>{doc.category}</td>
                            <td className={`${cell} whitespace-nowrap text-on-surface-variant max-md:hidden`}>{formatDate(doc.created_at)}</td>
                            <td className={`${cell} text-right`}>
                              <Button variant="quiet" icon="delete" onClick={() => setDeleteId(doc.id)} aria-label={`Move ${doc.filename} to the trash`}>
                                <span className="max-md:sr-only">Move to trash</span>
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination page={repoPage} total={repoTotal} pageSize={PAGE_SIZE} onPage={(p) => loadDocuments(p)} />
              </Panel>
            )}

            {/* ---------------- Add knowledge ---------------- */}
            {tab === "ingest" && (
              <div className="space-y-4">
                {ingestNotice}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Panel title="Upload a file" description="PDF, Word (DOCX), plain text or Markdown.">
                    <div className="space-y-5 p-5">
                      <label
                        htmlFor="file-upload"
                        className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                          selectedFile ? "border-primary bg-primary-container/40" : "border-outline-variant hover:border-outline hover:bg-surface-container-low"
                        }`}
                      >
                        <input
                          type="file"
                          id="file-upload"
                          className="sr-only"
                          accept=".pdf,.docx,.txt,.md"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        />
                        <Icon name={selectedFile ? "draft" : "upload_file"} className="text-[32px] text-on-surface-variant" />
                        {selectedFile ? (
                          <>
                            <span className="mt-3 font-semibold text-on-surface">{selectedFile.name}</span>
                            <span className="text-sm text-on-surface-variant">{(selectedFile.size / 1024).toFixed(0)} KB, ready to add</span>
                          </>
                        ) : (
                          <>
                            <span className="mt-3 font-semibold text-on-surface">Choose a file</span>
                            <span className="text-sm text-on-surface-variant">or drop it here</span>
                          </>
                        )}
                      </label>

                      {uploading && (
                        <div role="status" className="space-y-1.5">
                          <div className="flex justify-between text-sm text-on-surface-variant">
                            <span>{uploadProgress < 100 ? "Uploading" : "Reading and indexing the file"}</span>
                            <span className="tabular-nums">{uploadProgress}%</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-surface-container">
                            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${uploadProgress}%` }} />
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button write variant="primary" icon="note_add" onClick={handleFileUpload} disabled={!selectedFile || uploading} className="flex-1">
                          {uploading ? "Adding…" : "Add file"}
                        </Button>
                        {selectedFile && !uploading && (
                          <Button variant="secondary" onClick={() => setSelectedFile(null)}>
                            Remove
                          </Button>
                        )}
                      </div>
                      <p className="text-sm text-on-surface-variant">
                        The assistant splits the file into short passages and makes them searchable. Uploading the same file
                        twice is ignored.
                      </p>
                    </div>
                  </Panel>

                  <Panel title="Type an answer" description="For facts that aren't in a document yet, like a new phone number.">
                    <div className="space-y-4 p-5">
                      <div className="space-y-1.5">
                        <label htmlFor="manual-q" className="text-sm font-semibold text-on-surface">
                          Question people ask
                        </label>
                        <input
                          id="manual-q"
                          className={inputClass}
                          placeholder="How do I get a refund?"
                          value={manualQ}
                          onChange={(e) => setManualQ(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="manual-a" className="text-sm font-semibold text-on-surface">
                          Answer <span className="font-normal text-on-surface-variant">(required)</span>
                        </label>
                        <textarea
                          id="manual-a"
                          rows={5}
                          className={`${inputClass} resize-y`}
                          placeholder="Refunds are possible within 14 days of delivery. Bring the receipt to the showroom."
                          value={manualA}
                          onChange={(e) => setManualA(e.target.value)}
                        />
                        <p className="text-sm text-on-surface-variant">The assistant uses this wording when it answers.</p>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="manual-title" className="text-sm font-semibold text-on-surface">
                          Name in the document list <span className="font-normal text-on-surface-variant">(optional)</span>
                        </label>
                        <input
                          id="manual-title"
                          className={inputClass}
                          placeholder="Refund policy"
                          value={manualTitle}
                          onChange={(e) => setManualTitle(e.target.value)}
                        />
                      </div>
                      <Button write variant="primary" icon="add" onClick={handleManualIngest} disabled={!manualA.trim()} className="w-full">
                        Add answer
                      </Button>
                    </div>
                  </Panel>
                </div>
              </div>
            )}

            {/* ---------------- Conversations ---------------- */}
            {tab === "audit" && (
              <Panel>
                <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant px-5 py-4">
                  <SearchInput value={auditFilter} onChange={setAuditFilter} placeholder="Search conversations" />
                  <Segmented
                    label="Show"
                    value={auditScope}
                    onChange={setAuditScope}
                    options={[
                      { value: "all", label: "All" },
                      { value: "public", label: "Website visitors" },
                      { value: "admin", label: "Test chats" },
                    ]}
                  />
                  <label className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span>Sort</span>
                    <select
                      value={auditSort}
                      onChange={(e) => setAuditSort(e.target.value as "newest" | "oldest")}
                      className="rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-sm text-on-surface"
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                    </select>
                  </label>
                </div>

                {selectedAudit.size > 0 && (
                  <div className="flex items-center gap-3 border-b border-outline-variant bg-surface-container-low px-5 py-2.5 text-sm">
                    <span className="font-semibold text-on-surface">{selectedAudit.size} selected</span>
                    <Button
                      variant="danger"
                      icon="delete"
                      onClick={() =>
                        setBulkAction({
                          type: "delete-sessions",
                          ids: Array.from(selectedAudit) as string[],
                          label: `Delete ${selectedAudit.size} ${selectedAudit.size === 1 ? "conversation" : "conversations"}? This can't be undone.`,
                          confirmLabel: "Delete",
                          loadingLabel: "Deleting…",
                        })
                      }
                    >
                      Delete
                    </Button>
                    <Button variant="quiet" className="ml-auto" onClick={() => setSelectedAudit(new Set())}>
                      Clear selection
                    </Button>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className={tableHead}>
                      <tr>
                        <th className={`${cell} w-10`}>
                          <input
                            type="checkbox"
                            aria-label="Select all conversations on this page"
                            checked={sessions.length > 0 && sessions.every((s: any) => selectedAudit.has(s.id))}
                            onChange={(e) => setSelectedAudit(e.target.checked ? new Set(sessions.map((s: any) => s.id)) : new Set())}
                          />
                        </th>
                        <th className={cell}>Conversation</th>
                        <th className={`${cell} max-md:hidden`}>From</th>
                        <th className={cell}>Last message</th>
                        <th className={cell}>
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {sessions.length === 0 ? (
                        <tr>
                          <td colSpan={5}>
                            <EmptyState icon="forum" title={auditFilter ? "No conversations match" : "No conversations yet"}>
                              {auditFilter ? "Try another search." : "Questions from your website and your test chats appear here."}
                            </EmptyState>
                          </td>
                        </tr>
                      ) : (
                        sessions.map((sess: any) => (
                          <tr key={sess.id} className={selectedAudit.has(sess.id) ? "bg-primary-container/40" : "hover:bg-surface-container-low"}>
                            <td className={cell}>
                              <input
                                type="checkbox"
                                aria-label={`Select ${sess.title}`}
                                checked={selectedAudit.has(sess.id)}
                                onChange={(e) => setSelectedAudit(toggleIn(selectedAudit, sess.id, e.target.checked))}
                              />
                            </td>
                            <td className={`${cell} max-w-[420px]`}>
                              <button type="button" onClick={() => openAuditTrace(sess)} className="block max-w-full truncate text-left font-medium text-on-surface hover:underline underline-offset-4">
                                {sess.title === "New Conversation" ? "Untitled conversation" : sess.title}
                              </button>
                            </td>
                            <td className={`${cell} whitespace-nowrap text-on-surface-variant max-md:hidden`}>{sess.is_internal ? "Test chat" : "Website visitor"}</td>
                            <td className={`${cell} whitespace-nowrap text-on-surface-variant`}>{formatDateTime(sess.updated_at)}</td>
                            <td className={`${cell} text-right`}>
                              <Button
                                variant="quiet"
                                icon="delete"
                                aria-label={`Delete ${sess.title}`}
                                onClick={() =>
                                  setBulkAction({
                                    type: "delete-sessions",
                                    ids: [sess.id],
                                    label: "Delete this conversation? This can't be undone.",
                                    confirmLabel: "Delete",
                                    loadingLabel: "Deleting…",
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination page={auditPage} total={auditTotal} pageSize={AUDIT_PAGE_SIZE} onPage={(p) => loadAuditSessions(p)} />
              </Panel>
            )}

            {/* ---------------- Trash ---------------- */}
            {tab === "trash" && (
              <Panel>
                <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant px-5 py-4">
                  <SearchInput value={trashFilter} onChange={setTrashFilter} placeholder="Search the trash" />
                  <Segmented
                    label="Show"
                    value={trashType}
                    onChange={setTrashType}
                    options={[
                      { value: "all", label: "All" },
                      { value: "file", label: "Files" },
                      { value: "manual", label: "Typed answers" },
                    ]}
                  />
                </div>

                {selectedTrash.size > 0 && (
                  <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant bg-surface-container-low px-5 py-2.5 text-sm">
                    <span className="font-semibold text-on-surface">{selectedTrash.size} selected</span>
                    <Button
                      variant="secondary"
                      icon="restore_from_trash"
                      onClick={() =>
                        setBulkAction({
                          type: "restore-docs",
                          ids: Array.from(selectedTrash) as number[],
                          label: `Restore ${selectedTrash.size} ${selectedTrash.size === 1 ? "item" : "items"}? The assistant can use them again.`,
                          confirmLabel: "Restore",
                          loadingLabel: "Restoring…",
                        })
                      }
                    >
                      Restore
                    </Button>
                    <Button
                      variant="danger"
                      icon="delete_forever"
                      onClick={() =>
                        setBulkAction({
                          type: "destroy-docs",
                          ids: Array.from(selectedTrash) as number[],
                          label: `Delete ${selectedTrash.size} ${selectedTrash.size === 1 ? "item" : "items"} for good? This can't be undone.`,
                          confirmLabel: "Delete for good",
                          loadingLabel: "Deleting…",
                        })
                      }
                    >
                      Delete for good
                    </Button>
                    <Button variant="quiet" className="ml-auto" onClick={() => setSelectedTrash(new Set())}>
                      Clear selection
                    </Button>
                  </div>
                )}

                {trash.length === 0 ? (
                  <EmptyState icon="delete" title={trashFilter || trashType !== "all" ? "Nothing matches" : "The trash is empty"}>
                    {trashFilter || trashType !== "all" ? "Try another search." : "Documents you remove appear here, and you can restore them."}
                  </EmptyState>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className={tableHead}>
                        <tr>
                          <th className={`${cell} w-10`}>
                            <input
                              type="checkbox"
                              aria-label="Select everything in the trash on this page"
                              checked={trash.every((d: any) => selectedTrash.has(d.id))}
                              onChange={(e) => setSelectedTrash(e.target.checked ? new Set(trash.map((d: any) => d.id)) : new Set())}
                            />
                          </th>
                          <th className={cell}>Name</th>
                          <th className={cell}>Type</th>
                          <th className={cell}>Removed</th>
                          <th className={`${cell} text-right`}>
                            <span className="sr-only">Actions</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {trash.map((doc: any) => (
                          <tr key={doc.id} className={selectedTrash.has(doc.id) ? "bg-primary-container/40" : "hover:bg-surface-container-low"}>
                            <td className={cell}>
                              <input
                                type="checkbox"
                                aria-label={`Select ${doc.filename}`}
                                checked={selectedTrash.has(doc.id)}
                                onChange={(e) => setSelectedTrash(toggleIn(selectedTrash, doc.id, e.target.checked))}
                              />
                            </td>
                            <td className={`${cell} max-w-[320px]`}>
                              <span className="block truncate font-medium text-on-surface">{doc.filename}</span>
                            </td>
                            <td className={cell}>
                              <KindTag doc={doc} />
                            </td>
                            <td className={`${cell} whitespace-nowrap text-on-surface-variant`}>{formatDate(doc.deleted_at)}</td>
                            <td className={`${cell} whitespace-nowrap text-right`}>
                              <Button
                                variant="quiet"
                                icon="restore_from_trash"
                                onClick={() =>
                                  setBulkAction({
                                    type: "restore-docs",
                                    ids: [doc.id],
                                    label: `Restore ${doc.filename}? The assistant can use it again.`,
                                    confirmLabel: "Restore",
                                    loadingLabel: "Restoring…",
                                  })
                                }
                              >
                                Restore
                              </Button>
                              <Button
                                variant="quiet"
                                icon="delete_forever"
                                className="text-error hover:text-error"
                                onClick={() =>
                                  setBulkAction({
                                    type: "destroy-docs",
                                    ids: [doc.id],
                                    label: `Delete ${doc.filename} for good? This can't be undone.`,
                                    confirmLabel: "Delete for good",
                                    loadingLabel: "Deleting…",
                                  })
                                }
                              >
                                Delete for good
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <Pagination page={trashPage} total={trashTotal} pageSize={PAGE_SIZE} onPage={(p) => loadTrash(p)} />
              </Panel>
            )}

            {/* ---------------- Settings ---------------- */}
            {tab === "config" && (
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                  <Panel title="Answers" description="Cohere finds matching passages; Google's Gemini writes the answer in the visitor's language.">
                    <form onSubmit={handleSaveAiConfig} className="space-y-6 p-5">
                      <div className="space-y-2">
                        <div className="flex items-baseline justify-between">
                          <label htmlFor="threshold" className="text-sm font-semibold text-on-surface">
                            Match strictness
                          </label>
                          <output id="thresh-display" className="text-sm font-semibold tabular-nums text-on-surface">
                            {config?.similarity_threshold || "0.75"}
                          </output>
                        </div>
                        <input
                          type="range"
                          id="threshold"
                          name="threshold"
                          min="0.3"
                          max="0.95"
                          step="0.05"
                          defaultValue={config?.similarity_threshold || "0.75"}
                          onInput={(e) => {
                            const el = document.getElementById("thresh-display");
                            if (el) el.textContent = (e.target as HTMLInputElement).value;
                          }}
                          className="w-full accent-[var(--primary)]"
                        />
                        <div className="flex justify-between text-sm text-on-surface-variant">
                          <span>Looser: answers more, guesses more</span>
                          <span>Stricter: answers only close matches</span>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="greeting" className="text-sm font-semibold text-on-surface">
                          Greeting
                        </label>
                        <textarea id="greeting" name="greeting" defaultValue={config?.greeting_message} rows={2} className={`${inputClass} resize-y`} />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="fallback" className="text-sm font-semibold text-on-surface">
                          When the documents don&apos;t have the answer
                        </label>
                        <textarea id="fallback" name="fallback" defaultValue={config?.fallback_message} rows={2} className={`${inputClass} resize-y`} />
                      </div>
                      <div className="flex justify-end border-t border-outline-variant pt-4">
                        <Button write type="submit" variant="primary" disabled={aiSaving}>
                          {aiSaving ? "Saving…" : "Save answer settings"}
                        </Button>
                      </div>
                    </form>
                  </Panel>

                  <Panel
                    title="Starter questions"
                    description="Shown to new visitors, and again after a question the documents can't answer. Up to five."
                  >
                    <div className="space-y-3 p-5">
                      {suggestionInputs.map((q, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <label htmlFor={`starter-${i}`} className="sr-only">
                            Starter question {i + 1}
                          </label>
                          <input
                            id={`starter-${i}`}
                            value={q}
                            onChange={(e) => {
                              const next = [...suggestionInputs];
                              next[i] = e.target.value;
                              setSuggestionInputs(next);
                            }}
                            className={inputClass}
                            placeholder="How long does delivery take?"
                          />
                          <Button
                            write
                            variant="quiet"
                            icon="close"
                            aria-label={`Remove starter question ${i + 1}`}
                            onClick={() => setSuggestionInputs(suggestionInputs.filter((_, j) => j !== i))}
                          />
                        </div>
                      ))}
                      <div className="flex flex-wrap justify-between gap-2 border-t border-outline-variant pt-4">
                        <Button write variant="secondary" icon="add" disabled={suggestionInputs.length >= 5} onClick={() => setSuggestionInputs([...suggestionInputs, ""])}>
                          Add a question
                        </Button>
                        <Button
                          write
                          variant="primary"
                          onClick={async () => {
                            try {
                              await api.updateConfig({ suggested_questions: JSON.stringify(suggestionInputs.filter((s) => s.trim())) });
                              addNotification("Starter questions saved", "success");
                              refreshData();
                            } catch (err) {
                              addNotification(failureText(err, "The starter questions could not be saved."), "error");
                            }
                          }}
                        >
                          Save starter questions
                        </Button>
                      </div>
                    </div>
                  </Panel>
                </div>

                <Panel title="Your account" description="Change the password you sign in with.">
                  <form onSubmit={handleSaveIdentity} className="space-y-3 p-5">
                    <input type="password" value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} placeholder="Current password" aria-label="Current password" autoComplete="current-password" className={inputClass} />
                    <input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="New password, 10+ characters" aria-label="New password" autoComplete="new-password" className={inputClass} />
                    <input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="Repeat the new password" aria-label="Repeat the new password" autoComplete="new-password" className={inputClass} />
                    {error && <p role="alert" className="text-sm text-error">{error}</p>}
                    {success && <p role="status" className="text-sm text-secondary">{success}</p>}
                    <Button write type="submit" variant="primary" disabled={identitySaving} className="w-full">
                      {identitySaving ? "Saving…" : "Change password"}
                    </Button>
                  </form>
                </Panel>
              </div>
            )}
          </div>
        )}

        {/* ---------------- One conversation ---------------- */}
        {selectedSession && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-4 border-b border-outline-variant bg-surface-container-lowest px-6 py-4 lg:px-10">
              <Button variant="secondary" icon="arrow_back" onClick={() => setSelectedSession(null)}>
                Conversations
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold text-on-surface">{selectedSession.title}</h1>
                <p className="text-sm text-on-surface-variant">
                  {selectedSession.is_internal ? "Test chat" : "Website visitor"}, {sessionDetail.length} {sessionDetail.length === 1 ? "question" : "questions"}
                </p>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 max-md:flex-col">
              <nav aria-label="Questions in this conversation" className="w-full shrink-0 overflow-y-auto border-outline-variant bg-surface-container-low md:w-80 md:border-r max-md:max-h-48 max-md:border-b">
                {loadingDetail ? (
                  <div className="space-y-3 p-4">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-12 rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <ol>
                    {sessionDetail.map((msg, idx) => (
                      <li key={idx}>
                        <button
                          type="button"
                          aria-current={activeMsgIndex === idx ? "true" : undefined}
                          onClick={() => setActiveMsgIndex(idx)}
                          className={`flex w-full flex-col gap-0.5 border-b border-outline-variant px-5 py-3 text-left ${
                            activeMsgIndex === idx ? "bg-primary-container text-on-primary-container" : "hover:bg-surface-container"
                          }`}
                        >
                          <span className="line-clamp-2 text-sm font-medium">{msg.query}</span>
                          <span className="text-xs opacity-75">{formatDateTime(msg.timestamp)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </nav>

              <div className="min-w-0 flex-1 overflow-y-auto">
                {loadingDetail ? (
                  <div className="space-y-4 p-8">
                    <Skeleton className="h-24 rounded-2xl" />
                    <Skeleton className="h-48 rounded-2xl" />
                  </div>
                ) : sessionDetail[activeMsgIndex] ? (
                  <article className="mx-auto max-w-3xl space-y-8 px-6 py-8 lg:px-10">
                    <div>
                      <p className="text-sm font-semibold text-on-surface-variant">Question</p>
                      <p className="mt-1 text-xl font-medium text-on-surface">{sessionDetail[activeMsgIndex].query}</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-on-surface-variant">Answer</p>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed text-on-surface">{sessionDetail[activeMsgIndex].answer}</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-on-surface-variant">Passages the answer came from</p>
                      {sessionDetail[activeMsgIndex].context_used?.length ? (
                        <ul className="mt-3 space-y-3">
                          {sessionDetail[activeMsgIndex].context_used.map((src: any, ci: number) => (
                            <li key={ci} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                                <span className="font-semibold text-on-surface">{src.filename || "Unknown document"}</span>
                                {typeof src.score === "number" && <span className="tabular-nums text-on-surface-variant">{Math.round(src.score * 100)}% match</span>}
                              </div>
                              {typeof src.content === "string" && (
                                <p className="mt-2 font-serif leading-relaxed text-on-surface">
                                  <mark className="bg-primary-container text-on-primary-container [box-decoration-break:clone] rounded-sm px-0.5">
                                    {src.content.length > 420 ? src.content.slice(0, 420) + "…" : src.content}
                                  </mark>
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-on-surface-variant">
                          None. This was a greeting, an off-topic question, or the documents didn&apos;t have the answer.
                        </p>
                      )}
                    </div>
                  </article>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Move one document to the trash */}
      <Modal
        isOpen={deleteId !== null}
        onClose={() => !actionLoading && setDeleteId(null)}
        title="Move to trash?"
        footer={
          <>
            <Button variant="quiet" onClick={() => setDeleteId(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button variant="danger" icon="delete" onClick={() => deleteId && handleSoftDelete(deleteId)} disabled={actionLoading}>
              {actionLoading ? "Moving…" : "Move to trash"}
            </Button>
          </>
        }
      >
        <p className="text-on-surface">The assistant stops using this document. You can restore it from the trash.</p>
      </Modal>

      {/* Confirm a bulk or single action */}
      <Modal
        isOpen={bulkAction !== null}
        onClose={() => !actionLoading && setBulkAction(null)}
        title={bulkAction?.confirmLabel ? `${bulkAction.confirmLabel}?` : "Are you sure?"}
        footer={
          <>
            <Button variant="quiet" onClick={() => setBulkAction(null)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button write variant={bulkAction?.type === "restore-docs" ? "primary" : "danger"} onClick={handleBulkAction} disabled={actionLoading}>
              {actionLoading ? bulkAction?.loadingLabel : bulkAction?.confirmLabel}
            </Button>
          </>
        }
      >
        <p className="text-on-surface">{bulkAction?.label}</p>
      </Modal>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-background" />}>
      <DashboardContent />
    </Suspense>
  );
}
