"use client";

import React, { useState } from "react";

interface GenerateButtonProps {
  type: "chain" | "gift_message" | "thank_you";
  context?: Record<string, unknown>;
  onResult: (data: { name?: string; description?: string; message?: string }) => void;
  label?: string;
  className?: string;
}

// Small "✨ Generate" button used next to text fields. Calls /api/generate,
// which uses the Surplus chat API on the server.
export function GenerateButton({
  type,
  context,
  onResult,
  label = "✨ Generate",
  className,
}: GenerateButtonProps) {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const run = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, context }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "failed");
      onResult(json.data || {});
    } catch (err) {
      console.error("[GenerateButton] failed:", err);
      setFailed(true);
      setTimeout(() => setFailed(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={run}
      disabled={loading}
      title="Generate with AI"
      className={
        className ||
        "shrink-0 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60"
      }
    >
      {loading ? "…" : failed ? "retry" : label}
    </button>
  );
}
