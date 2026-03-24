"use client";

import { useState } from "react";
import type { DiagnosisOutput } from "@/lib/schema";
import { FAILURE_STAGES } from "@/lib/taxonomy";

const SEVERITY_COLORS = {
  recoverable: "bg-green-100 text-green-800",
  degraded: "bg-yellow-100 text-yellow-800",
  catastrophic: "bg-red-100 text-red-800",
} as const;

export default function Home() {
  const [input, setInput] = useState("");
  const [diagnosis, setDiagnosis] = useState<DiagnosisOutput | null>(null);
  const [notAgentFailure, setNotAgentFailure] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleDiagnose() {
    if (!input.trim()) return;

    setLoading(true);
    setError(null);
    setDiagnosis(null);
    setNotAgentFailure(null);

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Error ${res.status}`);
        return;
      }

      if (data.is_agent_failure === false) {
        setNotAgentFailure(data.message);
        return;
      }

      setDiagnosis(data.diagnosis);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col gap-6 py-12 px-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Agent Failure Diagnostics
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Paste your agent&apos;s error, log, or behavior description. Get a
            structured diagnosis.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <textarea
            className="w-full h-48 rounded-lg border border-zinc-300 bg-white p-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-900"
            placeholder={`Paste your agent error, log output, or describe what happened...\n\nExamples:\n- "My LangChain agent keeps calling the same tool in a loop"\n- "CrewAI agent says it completed the task but output is empty"\n- Paste a full stack trace or error log`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            className="self-start rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            onClick={handleDiagnose}
            disabled={loading || !input.trim()}
          >
            {loading ? "Diagnosing..." : "Diagnose"}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {notAgentFailure && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {notAgentFailure}
          </div>
        )}

        {diagnosis && <DiagnosticReport diagnosis={diagnosis} />}
      </main>
    </div>
  );
}

function DiagnosticReport({ diagnosis }: { diagnosis: DiagnosisOutput }) {
  const stage =
    FAILURE_STAGES[diagnosis.failure_stage as keyof typeof FAILURE_STAGES];

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      {/* Title */}
      <h2 className="text-lg font-semibold">{diagnosis.title}</h2>

      {/* Header row: stage, type, severity, confidence */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-zinc-100 px-2 py-1 text-xs font-medium dark:bg-zinc-800">
          {stage?.label ?? diagnosis.failure_stage}
        </span>
        <span className="rounded bg-zinc-100 px-2 py-1 font-mono text-xs dark:bg-zinc-800">
          {diagnosis.failure_type}
        </span>
        <span
          className={`rounded px-2 py-1 text-xs font-semibold ${SEVERITY_COLORS[diagnosis.severity]}`}
        >
          {diagnosis.severity}
        </span>
        <span className="ml-auto text-xs text-zinc-400">
          {Math.round(diagnosis.confidence * 100)}% confidence
        </span>
      </div>

      {diagnosis.detected_framework && (
        <p className="text-xs text-zinc-500">
          Detected framework:{" "}
          <span className="font-medium">{diagnosis.detected_framework}</span>
        </p>
      )}

      {/* Root cause */}
      <div>
        <h3 className="text-sm font-semibold">Root Cause</h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
          {diagnosis.root_cause}
        </p>
      </div>

      {/* Fix suggestions */}
      <div>
        <h3 className="text-sm font-semibold">Fix Suggestions</h3>
        <ol className="mt-1 list-decimal list-inside space-y-2">
          {diagnosis.fix_suggestions.map((fix, i) => (
            <li
              key={i}
              className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap"
            >
              {fix}
            </li>
          ))}
        </ol>
      </div>

      {/* Related failures */}
      <div>
        <h3 className="text-sm font-semibold">Related Failures</h3>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {diagnosis.related_failures.map((f) => (
            <span
              key={f}
              className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs dark:bg-zinc-800"
            >
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
