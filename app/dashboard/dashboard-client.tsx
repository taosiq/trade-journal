"use client";

import type { Trade, TradeType } from "@/lib/types";
import Link from "next/link";
import { useMemo, useState } from "react";
import AIInsights from "./ai-insights";
import Charts from "./charts";
import TradesList from "./trades-list";

type Filter = "all" | TradeType;

export default function DashboardClient({ trades }: { trades: Trade[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return trades;
    return trades.filter((t) => t.trade_type === filter);
  }, [trades, filter]);

  const closedTrades = filtered.filter((t) => t.exit_price !== null);
  const wins = closedTrades.filter((t) => t.is_win === true);
  const losses = closedTrades.filter((t) => t.is_win === false);

  const winRate =
    closedTrades.length > 0 ? (wins.length / closedTrades.length) * 100 : null;
  const grossWin = wins.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + (t.pnl || 0), 0));
  const profitFactor =
    grossLoss > 0 ? grossWin / grossLoss : wins.length > 0 ? Infinity : null;
  const netPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);

  const futuresTrades = filtered.filter((t) => t.trade_type === "futures");
  const avgLeverage =
    futuresTrades.length > 0
      ? futuresTrades.reduce((sum, t) => sum + (Number(t.leverage) || 1), 0) /
        futuresTrades.length
      : null;

  const showLeverageKpi =
    filter === "futures" || (filter === "all" && futuresTrades.length > 0);

  const kpis = [
    {
      label: "TOTAL TRADES",
      value: filtered.length.toString(),
      sub: filter === "all" ? "ALL TIME" : filter.toUpperCase(),
    },
    {
      label: "WIN RATE",
      value: winRate !== null ? `${winRate.toFixed(1)}%` : "—",
      sub: `${wins.length}W · ${losses.length}L`,
    },
    {
      label: "PROFIT FACTOR",
      value:
        profitFactor === null
          ? "—"
          : profitFactor === Infinity
            ? "∞"
            : profitFactor.toFixed(2),
      sub: "GROSS WIN ÷ LOSS",
    },
    {
      label: showLeverageKpi ? "AVG LEVERAGE" : "NET P&L",
      value: showLeverageKpi
        ? avgLeverage
          ? `${avgLeverage.toFixed(1)}x`
          : "—"
        : closedTrades.length === 0
          ? "—"
          : `${netPnL >= 0 ? "+" : ""}${netPnL.toFixed(2)}`,
      sub: showLeverageKpi
        ? `${futuresTrades.length} FUTURES TRADES`
        : "REALIZED",
      color: showLeverageKpi
        ? "default"
        : closedTrades.length === 0
          ? "default"
          : netPnL >= 0
            ? "win"
            : "loss",
    },
  ];

  return (
    <>
      <header className="border-b border-border/50 bg-black/40">
        <div className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="ticker-tape text-gold mb-3">YOUR LEDGER</div>
            <h1 className="font-serif text-5xl font-bold mb-2">
              Trading{" "}
              <span className="gold-gradient-text italic">Dashboard</span>
            </h1>
            <p className="text-foreground/50">
              Discipline compounds. Track every trade. Study every loss.
            </p>
          </div>
          <Link
            href="/dashboard/new-trade"
            className="px-6 py-3 bg-gold text-ink font-semibold rounded-sm hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all tracking-wider"
          >
            + NEW TRADE
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8 border-b border-border/50">
          {(
            [
              { key: "all", label: "ALL TRADES", color: "gold" },
              { key: "spot", label: "SPOT", color: "gold" },
              { key: "futures", label: "FUTURES", color: "purple" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as Filter)}
              className={`px-6 py-3 ticker-tape transition relative ${
                filter === tab.key
                  ? tab.color === "purple"
                    ? "text-purple-300"
                    : "text-gold"
                  : "text-foreground/40 hover:text-foreground/70"
              }`}
            >
              {tab.label}
              {filter === tab.key && (
                <span
                  className={`absolute bottom-0 left-0 right-0 h-px ${
                    tab.color === "purple" ? "bg-purple-400" : "bg-gold"
                  }`}
                />
              )}
            </button>
          ))}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border/30 mb-6">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="bg-black p-6 hover:bg-slate-950/50 transition group"
            >
              <div className="ticker-tape text-foreground/40 mb-3 group-hover:text-gold transition">
                {kpi.label}
              </div>
              <div
                className={`font-serif text-4xl font-bold mb-2 ${
                  kpi.color === "win"
                    ? "text-emerald-400"
                    : kpi.color === "loss"
                      ? "text-red-400"
                      : ""
                }`}
              >
                {kpi.value}
              </div>
              <div className="ticker-tape text-foreground/30">{kpi.sub}</div>
            </div>
          ))}
        </div>

        {/* Net P&L bar (when leverage took the KPI slot) */}
        {showLeverageKpi && closedTrades.length > 0 && (
          <div className="bg-black border border-border p-4 mb-10 flex items-center justify-between">
            <div className="ticker-tape text-foreground/40">
              NET P&L · {filter.toUpperCase()}
            </div>
            <div
              className={`font-mono text-2xl font-bold ${
                netPnL >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {netPnL >= 0 ? "+" : ""}
              {netPnL.toFixed(2)}
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="terminal-glow gold-border bg-slate-950/40 backdrop-blur-sm p-16 rounded-sm text-center">
            <div className="ticker-tape text-gold mb-4">
              {filter === "all"
                ? "AWAITING FIRST TRADE"
                : `NO ${filter.toUpperCase()} TRADES YET`}
            </div>
            <h2 className="font-serif text-3xl font-bold mb-3">
              Your <span className="gold-gradient-text italic">edge</span>{" "}
              begins here.
            </h2>
            <p className="text-foreground/50 max-w-md mx-auto mb-8">
              Log your first trade to unlock analytics, pattern detection, and
              AI-powered psychological feedback.
            </p>
            <Link
              href="/dashboard/new-trade"
              className="inline-block px-8 py-4 bg-gold text-ink font-semibold rounded-sm hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all tracking-wider"
            >
              LOG TRADE →
            </Link>
          </div>
        ) : (
          <>
            <AIInsights trades={filtered} />
            <Charts trades={filtered} />
            <TradesList trades={filtered} />
          </>
        )}
      </div>
    </>
  );
}
