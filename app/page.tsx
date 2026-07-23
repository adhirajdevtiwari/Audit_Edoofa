"use client";

import { useState } from "react";
import type { AuditResult } from "@/lib/prompt";
import { AUDIT_FRAMEWORK } from "@/lib/framework";

const severityColor: Record<string, string> = {
  High: "#dc2626",
  Medium: "#d97706",
  Low: "#65a30d",
};

export default function Home() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AuditResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!files || !files.length) return;
    setLoading(true);
    setError(null);
    setResults(null);

    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append("files", f));

    try {
      const res = await fetch("/api/analyze", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.sheetsError) alert("SHEETS ERROR: " + data.sheetsError);
      setResults(data.results);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // Group all findings across conversations by category, so patterns across
  // students are visible, not just a per-conversation flat list.
  const byCategory: Record<string, { conversation: string; finding: any }[]> = {};
  if (results) {
    for (const r of results) {
      for (const f of r.findings) {
        if (!byCategory[f.category]) byCategory[f.category] = [];
        byCategory[f.category].push({ conversation: r.conversation, finding: f });
      }
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "40px 20px", fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>Edoofa Conversation Audit Tool</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>
        Upload one or more WhatsApp chat exports (.txt) to generate a findings report.
      </p>

      <div style={{ border: "1px dashed #999", padding: 20, borderRadius: 8, marginBottom: 20 }}>
        <input
          type="file"
          multiple
          accept=".txt"
          onChange={(e) => setFiles(e.target.files)}
        />
        <button
          onClick={handleAnalyze}
          disabled={loading || !files}
          style={{
            marginLeft: 16,
            padding: "8px 16px",
            background: "#111",
            color: "#fff",
            borderRadius: 6,
            border: "none",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Analyzing..." : "Run Analysis"}
        </button>
      </div>

      {error && <p style={{ color: "#dc2626" }}>{error}</p>}

      {results && (
        <div>
          <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>Findings by Category</h2>
          {AUDIT_FRAMEWORK.map((cat) => {
            const items = byCategory[cat.key];
            if (!items?.length) return null;
            return (
              <div key={cat.key} style={{ marginBottom: 28 }}>
                <h3 style={{ fontSize: 16, marginBottom: 4 }}>{cat.name}</h3>
                <p style={{ fontSize: 13, color: "#666", marginBottom: 10 }}>{cat.measures}</p>
                {items.map((item, i) => (
                  <div
                    key={i}
                    style={{
                      border: "1px solid #e5e5e5",
                      borderLeft: `4px solid ${severityColor[item.finding.severity] ?? "#999"}`,
                      padding: 12,
                      borderRadius: 6,
                      marginBottom: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>{item.finding.title}</strong>
                      <span style={{ fontSize: 12, color: severityColor[item.finding.severity] }}>
                        {item.finding.severity}
                      </span>
                    </div>
                    <p style={{ fontSize: 13, margin: "6px 0" }}>{item.finding.issue}</p>
                    <p style={{ fontSize: 12, color: "#555" }}>
                      <em>Why it matters:</em> {item.finding.why_it_matters}
                    </p>
                    <p style={{ fontSize: 12, color: "#888", marginTop: 6 }}>
                      {item.conversation} · messages [{item.finding.message_indices.join(", ")}]
                    </p>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
