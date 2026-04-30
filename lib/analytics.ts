import type { Trade } from "./types";

export function buildEquityCurve(trades: Trade[]) {
  const closed = trades
    .filter((t) => t.entry_time && t.pnl !== null)
    .sort((a, b) => new Date(a.entry_time).getTime() - new Date(b.entry_time).getTime());

  let cumulative = 0;
  const points = closed.map((t, i) => {
    cumulative += Number(t.pnl) || 0;
    return {
      tradeNumber: i + 1,
      date: new Date(t.entry_time).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      pnl: Number(t.pnl),
      cumulative: Number(cumulative.toFixed(2)),
      symbol: t.symbol,
    };
  });

  if (points.length > 0) {
    return [{ tradeNumber: 0, date: "Start", pnl: 0, cumulative: 0, symbol: "" }, ...points];
  }
  return points;
}

type StrategyBucket = { strategy: string; totalPnL: number; count: number; wins: number };
type EmotionBucket = { emotion: string; total: number; wins: number; pnl: number };
type ExchangeBucket = { exchange: string; totalPnL: number; count: number; wins: number };

export function buildStrategyBreakdown(trades: Trade[]) {
  const closed = trades.filter((t) => t.pnl !== null);
  const byStrategy: Record<string, StrategyBucket> = {};

  closed.forEach((t) => {
    const key = t.strategy || "Untagged";
    if (!byStrategy[key]) {
      byStrategy[key] = { strategy: key, totalPnL: 0, count: 0, wins: 0 };
    }
    byStrategy[key].totalPnL += Number(t.pnl) || 0;
    byStrategy[key].count += 1;
    if (t.is_win) byStrategy[key].wins += 1;
  });

  return Object.values(byStrategy)
    .map((s) => ({
      ...s,
      totalPnL: Number(s.totalPnL.toFixed(2)),
      winRate: Number(((s.wins / s.count) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.totalPnL - a.totalPnL);
}

export function buildEmotionBreakdown(trades: Trade[]) {
  const closed = trades.filter((t) => t.is_win !== null && t.emotion_before);
  const byEmotion: Record<string, EmotionBucket> = {};

  closed.forEach((t) => {
    const key = t.emotion_before!;
    if (!byEmotion[key]) {
      byEmotion[key] = { emotion: key, total: 0, wins: 0, pnl: 0 };
    }
    byEmotion[key].total += 1;
    byEmotion[key].pnl += Number(t.pnl) || 0;
    if (t.is_win) byEmotion[key].wins += 1;
  });

  return Object.values(byEmotion)
    .map((e) => ({
      emotion: e.emotion.toUpperCase(),
      winRate: Number(((e.wins / e.total) * 100).toFixed(1)),
      pnl: Number(e.pnl.toFixed(2)),
      count: e.total,
    }))
    .sort((a, b) => b.winRate - a.winRate);
}

export function buildExchangeBreakdown(trades: Trade[]) {
  const closed = trades.filter((t) => t.pnl !== null && t.exchange);
  const byExchange: Record<string, ExchangeBucket> = {};

  closed.forEach((t) => {
    const key = t.exchange!;
    if (!byExchange[key]) {
      byExchange[key] = { exchange: key, totalPnL: 0, count: 0, wins: 0 };
    }
    byExchange[key].totalPnL += Number(t.pnl) || 0;
    byExchange[key].count += 1;
    if (t.is_win) byExchange[key].wins += 1;
  });

  return Object.values(byExchange)
    .map((e) => ({
      ...e,
      totalPnL: Number(e.totalPnL.toFixed(2)),
      winRate: Number(((e.wins / e.count) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.totalPnL - a.totalPnL);
}