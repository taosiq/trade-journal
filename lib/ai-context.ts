import { calculateDisciplineScore } from "./discipline";
import type { Trade } from "./types";

type StrategyBucket = { count: number; wins: number; pnl: number };
type EmotionBucket = { count: number; wins: number; pnl: number };

export function buildTradeContext(trades: Trade[]): string {
  if (trades.length === 0) return "No trades to analyze.";

  const closed = trades.filter((t) => t.exit_price !== null && t.pnl !== null);
  const wins = closed.filter((t) => t.is_win === true);
  const losses = closed.filter((t) => t.is_win === false);

  const winRate =
    closed.length > 0 ? ((wins.length / closed.length) * 100).toFixed(1) : "0";
  const netPnL = closed.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
  const grossWin = wins.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
  const grossLoss = Math.abs(
    losses.reduce((s, t) => s + (Number(t.pnl) || 0), 0),
  );
  const profitFactor = grossLoss > 0 ? (grossWin / grossLoss).toFixed(2) : "∞";
  const avgWin = wins.length > 0 ? grossWin / wins.length : 0;
  const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;

  const byStrategy: Record<string, StrategyBucket> = {};
  closed.forEach((t) => {
    const k = t.strategy || "Untagged";
    if (!byStrategy[k]) byStrategy[k] = { count: 0, wins: 0, pnl: 0 };
    byStrategy[k].count += 1;
    byStrategy[k].pnl += Number(t.pnl) || 0;
    if (t.is_win) byStrategy[k].wins += 1;
  });

  const byEmotion: Record<string, EmotionBucket> = {};
  closed.forEach((t) => {
    if (!t.emotion_before) return;
    const k = t.emotion_before;
    if (!byEmotion[k]) byEmotion[k] = { count: 0, wins: 0, pnl: 0 };
    byEmotion[k].count += 1;
    byEmotion[k].pnl += Number(t.pnl) || 0;
    if (t.is_win) byEmotion[k].wins += 1;
  });

  const mistakeCount: Record<string, number> = {};
  trades.forEach((t) => {
    (t.mistakes || []).forEach((m) => {
      mistakeCount[m] = (mistakeCount[m] || 0) + 1;
    });
  });

  const planFollowedPct = (
    (trades.filter((t) => t.followed_plan).length / trades.length) *
    100
  ).toFixed(0);
  const discipline = calculateDisciplineScore(trades);

  const lines: string[] = [];
  lines.push("=== OVERALL STATS ===");
  lines.push(
    `Total trades: ${trades.length} (${closed.length} closed, ${trades.length - closed.length} open)`,
  );
  lines.push(`Win rate: ${winRate}% (${wins.length}W / ${losses.length}L)`);
  lines.push(`Net P&L: ${netPnL.toFixed(2)}`);
  lines.push(`Profit factor: ${profitFactor}`);
  lines.push(`Average win: +${avgWin.toFixed(2)}`);
  lines.push(`Average loss: -${avgLoss.toFixed(2)}`);
  lines.push(`Plan followed: ${planFollowedPct}% of trades`);
  lines.push(`Discipline score: ${discipline.score}/100 (${discipline.grade})`);

  lines.push("\n=== BY STRATEGY ===");
  Object.entries(byStrategy).forEach(([k, v]) => {
    const wr = ((v.wins / v.count) * 100).toFixed(0);
    lines.push(
      `${k}: ${v.count} trades, ${wr}% win rate, ${v.pnl.toFixed(2)} P&L`,
    );
  });

  if (Object.keys(byEmotion).length > 0) {
    lines.push("\n=== BY EMOTION BEFORE TRADE ===");
    Object.entries(byEmotion).forEach(([k, v]) => {
      const wr = ((v.wins / v.count) * 100).toFixed(0);
      lines.push(
        `${k}: ${v.count} trades, ${wr}% win rate, ${v.pnl.toFixed(2)} P&L`,
      );
    });
  }

  if (Object.keys(mistakeCount).length > 0) {
    lines.push("\n=== MISTAKE FREQUENCY ===");
    Object.entries(mistakeCount)
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => {
        lines.push(`${k}: ${v} occurrences`);
      });
  }

  lines.push("\n=== INDIVIDUAL TRADES (chronological) ===");
  const sorted = [...trades].sort(
    (a, b) =>
      new Date(a.entry_time).getTime() - new Date(b.entry_time).getTime(),
  );
  sorted.forEach((t, i) => {
    const result =
      t.exit_price === null
        ? "OPEN"
        : t.is_win
          ? `WIN +${Number(t.pnl).toFixed(2)}`
          : `LOSS ${Number(t.pnl).toFixed(2)}`;
    const lev = t.trade_type === "futures" ? ` ${t.leverage}x` : "";
    const emo = t.emotion_before ? ` [${t.emotion_before}]` : "";
    const plan = t.followed_plan ? "" : " ⚠plan-broken";
    const mist = t.mistakes?.length
      ? ` mistakes:[${t.mistakes.join(",")}]`
      : "";
    const setup = t.setup_quality ? ` setup:${t.setup_quality}` : "";
    lines.push(
      `#${i + 1} ${t.symbol} ${t.trade_type}${lev} ${t.direction.toUpperCase()} → ${result}${emo}${setup}${plan}${mist}`,
    );
  });

  return lines.join("\n");
}

export function buildSingleTradeContext(trade: Trade): string {
  const lines: string[] = [];
  lines.push(`Symbol: ${trade.symbol} (${trade.exchange || "unknown"})`);
  lines.push(
    `Type: ${trade.trade_type}${trade.leverage && trade.leverage > 1 ? ` ${trade.leverage}x leverage` : ""}`,
  );
  lines.push(`Direction: ${trade.direction.toUpperCase()}`);
  lines.push(`Entry: ${trade.entry_price}`);
  if (trade.exit_price !== null) {
    lines.push(`Exit: ${trade.exit_price}`);
    lines.push(
      `Result: ${trade.is_win ? "WIN" : "LOSS"} (${Number(trade.pnl).toFixed(2)})`,
    );
  } else {
    lines.push(`Status: OPEN`);
  }
  lines.push(`Quantity: ${trade.quantity}`);
  if (trade.position_size) lines.push(`Position size: $${trade.position_size}`);
  if (trade.stop_loss) lines.push(`Stop loss: ${trade.stop_loss}`);
  if (trade.take_profit) lines.push(`Take profit: ${trade.take_profit}`);
  if (trade.strategy) lines.push(`Strategy: ${trade.strategy}`);
  if (trade.setup_quality) lines.push(`Setup quality: ${trade.setup_quality}`);
  if (trade.emotion_before)
    lines.push(`Emotion before: ${trade.emotion_before}`);
  if (trade.emotion_after) lines.push(`Emotion after: ${trade.emotion_after}`);
  lines.push(`Followed plan: ${trade.followed_plan ? "yes" : "no"}`);
  if (trade.mistakes?.length)
    lines.push(`Mistakes: ${trade.mistakes.join(", ")}`);
  if (trade.notes) lines.push(`Trader notes: ${trade.notes}`);
  return lines.join("\n");
}
