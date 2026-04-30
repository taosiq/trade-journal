"use client";

import { calculateDisciplineScore } from "@/lib/discipline";
import type { Trade } from "@/lib/types";
import { useEffect, useState } from "react";

type Insight = {
  id?: string;
  pattern_detection: string;
  psychology_reading: string;
  strategy_audit: string;
  action_items: string[];
  discipline_score: number;
  created_at?: string;
};

export default function AIInsights({ trades }: { trades: Trade[] }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);
  const [history, setHistory] = useState<Insight[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Insight | null>(null);
  const [deleting, setDeleting] = useState(false);

  const discipline = calculateDisciplineScore(trades);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.json())
      .then((data) => {
        if (data.insights?.length > 0) {
          setHistory(data.insights);
          setInsight(data.insights[0]);
        }
      })
      .catch(() => {});
  }, []);

  async function generateInsight() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/insights", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate insights");
        setLoading(false);
        return;
      }
      setInsight(data);
      setHistory((prev) => [data, ...prev]);
    } catch {
      setError("Network error. Try again.");
    }
    setLoading(false);
  }

  async function handleDelete(target: Insight) {
    if (!target.id) {
      setConfirmDelete(null);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/insights", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to delete report");
        setDeleting(false);
        setConfirmDelete(null);
        return;
      }
      // Remove from history
      const newHistory = history.filter((h) => h.id !== target.id);
      setHistory(newHistory);
      // If the deleted report was the currently shown one, switch to the next
      if (insight?.id === target.id) {
        setInsight(newHistory[0] || null);
      }
    } catch {
      setError("Network error during deletion. Try again.");
    }
    setDeleting(false);
    setConfirmDelete(null);
  }

  const scoreColor =
    discipline.score >= 80
      ? "text-emerald-400"
      : discipline.score >= 60
        ? "text-gold"
        : discipline.score >= 40
          ? "text-amber-400"
          : "text-red-400";

  const scoreRingColor =
    discipline.score >= 80
      ? "#34d399"
      : discipline.score >= 60
        ? "#d4af37"
        : discipline.score >= 40
          ? "#f59e0b"
          : "#f87171";

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (discipline.score / 100) * circumference;

  return (
    <>
      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          onClick={() => !deleting && setConfirmDelete(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-950 gold-border rounded-sm p-8 max-w-md w-full"
          >
            <div className="ticker-tape text-red-400 mb-3">⚠ DELETE REPORT</div>
            <h3 className="font-serif text-2xl font-bold mb-3">
              Remove this AI report?
            </h3>
            <p className="text-foreground/60 mb-6 text-sm">
              You're about to delete the report from{" "}
              <span className="font-mono text-gold">
                {confirmDelete.created_at
                  ? new Date(confirmDelete.created_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "RECENT"}
              </span>
              . This cannot be undone — but you can always generate a new one.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="flex-1 py-3 gold-border rounded-sm hover:bg-gold/5 transition ticker-tape disabled:opacity-50"
              >
                CANCEL
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={deleting}
                className="flex-1 py-3 bg-red-500/20 text-red-400 border border-red-500/50 rounded-sm hover:bg-red-500/30 transition ticker-tape disabled:opacity-50"
              >
                {deleting ? "DELETING..." : "DELETE"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="gold-border bg-slate-950/40 rounded-sm p-6">
          <div className="ticker-tape text-gold mb-4">DISCIPLINE</div>
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative">
              <svg width="180" height="180" viewBox="0 0 180 180">
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  stroke="#2a2a2a"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  stroke={scoreRingColor}
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  transform="rotate(-90 90 90)"
                  style={{ transition: "stroke-dashoffset 1s ease-out" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className={`font-serif text-5xl font-bold ${scoreColor}`}>
                  {discipline.score}
                </div>
                <div className={`ticker-tape ${scoreColor}`}>
                  GRADE {discipline.grade}
                </div>
              </div>
            </div>
            <div className="mt-6 w-full space-y-2">
              {discipline.breakdown.map((b) => {
                const pct = (b.score / b.max) * 100;
                return (
                  <div key={b.label}>
                    <div className="flex justify-between ticker-tape text-foreground/60 mb-1">
                      <span>{b.label}</span>
                      <span className="font-mono">
                        {b.score}/{b.max}
                      </span>
                    </div>
                    <div className="h-1 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gold transition-all duration-1000"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 gold-border bg-slate-950/40 rounded-sm p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div>
              <div className="ticker-tape text-gold mb-1">AI COACH</div>
              <h3 className="font-serif text-2xl font-bold">
                Performance{" "}
                <span className="gold-gradient-text italic">audit</span>
              </h3>
            </div>
            <div className="flex gap-2">
              {history.length > 0 && (
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="px-3 py-2 ticker-tape text-foreground/60 border border-border rounded-sm hover:border-gold/40 hover:text-gold transition"
                >
                  {showHistory
                    ? "✕ HIDE"
                    : `⏱ ${history.length} REPORT${history.length === 1 ? "" : "S"}`}
                </button>
              )}
              <button
                onClick={generateInsight}
                disabled={loading || trades.length < 3}
                className="px-5 py-2 bg-gold text-ink font-semibold rounded-sm hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition disabled:opacity-40 disabled:cursor-not-allowed text-sm tracking-wider"
              >
                {loading ? "ANALYZING..." : "⚡ GENERATE"}
              </button>
            </div>
          </div>

          {showHistory && history.length > 0 && (
            <div className="mb-4 max-h-48 overflow-y-auto bg-black/40 rounded-sm border border-border p-2 space-y-1">
              {history.map((h, i) => (
                <div
                  key={h.id || i}
                  className={`flex items-center gap-2 px-2 rounded-sm transition ${
                    insight?.id === h.id ? "bg-gold/15" : "hover:bg-slate-950"
                  }`}
                >
                  <button
                    onClick={() => {
                      setInsight(h);
                      setShowHistory(false);
                    }}
                    className="flex-1 text-left py-2 transition text-xs"
                  >
                    <span
                      className={`ticker-tape ${insight?.id === h.id ? "text-gold" : "text-foreground/70"}`}
                    >
                      {h.created_at
                        ? new Date(h.created_at).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "RECENT"}
                    </span>
                    <span className="ml-3 font-mono">
                      SCORE {h.discipline_score}
                    </span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDelete(h);
                    }}
                    className="px-2 py-1 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-sm transition text-xs ticker-tape"
                    title="Delete this report"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="px-4 py-3 border border-red-900/50 bg-red-950/30 text-red-400 text-sm rounded-sm font-mono mb-4">
              {error}
            </div>
          )}

          {trades.length < 3 && !insight && (
            <div className="flex-1 flex items-center justify-center text-center py-12">
              <div>
                <div className="ticker-tape text-foreground/40 mb-3">
                  INSUFFICIENT DATA
                </div>
                <p className="text-foreground/60 max-w-sm">
                  Log at least 3 trades to unlock AI analysis. Patterns need
                  data.
                </p>
              </div>
            </div>
          )}

          {!insight && trades.length >= 3 && !loading && (
            <div className="flex-1 flex items-center justify-center text-center py-12">
              <div>
                <div className="ticker-tape text-gold mb-3">
                  READY TO ANALYZE
                </div>
                <p className="text-foreground/60 max-w-sm">
                  Click{" "}
                  <span className="text-gold font-semibold">GENERATE</span> to
                  have the AI coach review your {trades.length} trades.
                </p>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex-1 flex items-center justify-center text-center py-12">
              <div>
                <div className="flex justify-center mb-3 gap-1">
                  <div className="w-2 h-2 bg-gold rounded-full live-dot" />
                  <div
                    className="w-2 h-2 bg-gold rounded-full live-dot"
                    style={{ animationDelay: "0.2s" }}
                  />
                  <div
                    className="w-2 h-2 bg-gold rounded-full live-dot"
                    style={{ animationDelay: "0.4s" }}
                  />
                </div>
                <div className="ticker-tape text-gold mb-2">
                  ANALYZING TRADES
                </div>
                <p className="text-foreground/40 text-sm">
                  Coach is reading your psychology...
                </p>
              </div>
            </div>
          )}

          {insight && !loading && (
            <div className="space-y-5 flex-1">
              <InsightSection
                label="PATTERN DETECTION"
                accent="text-gold"
                text={insight.pattern_detection}
              />
              <InsightSection
                label="PSYCHOLOGY READING"
                accent="text-purple-300"
                text={insight.psychology_reading}
              />
              <InsightSection
                label="STRATEGY AUDIT"
                accent="text-emerald-400"
                text={insight.strategy_audit}
              />
              <div className="pt-2 border-t border-border/50">
                <div className="ticker-tape text-red-400 mb-3">
                  ACTION ITEMS
                </div>
                <div className="space-y-2">
                  {insight.action_items.map((item, i) => (
                    <div
                      key={i}
                      className="flex gap-3 items-start text-sm bg-black/30 p-3 rounded-sm border border-border/40"
                    >
                      <span className="font-mono text-red-400 flex-shrink-0">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-foreground/90">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delete button for current report */}
              {insight.id && (
                <div className="pt-4 border-t border-border/30 flex items-center justify-between flex-wrap gap-3">
                  <div className="ticker-tape text-foreground/40">
                    {insight.created_at
                      ? `GENERATED ${new Date(
                          insight.created_at,
                        ).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : ""}
                  </div>
                  <button
                    onClick={() => setConfirmDelete(insight)}
                    className="px-4 py-2 ticker-tape border border-red-500/40 text-red-400 rounded-sm hover:bg-red-500/10 transition"
                  >
                    ✗ DELETE THIS REPORT
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function InsightSection({
  label,
  accent,
  text,
}: {
  label: string;
  accent: string;
  text: string;
}) {
  return (
    <div>
      <div className={`ticker-tape mb-2 ${accent}`}>{label}</div>
      <p className="text-foreground/85 leading-relaxed text-[15px]">{text}</p>
    </div>
  );
}
