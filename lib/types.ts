export type Direction = "long" | "short";
export type TradeType = "spot" | "futures";
export type SetupQuality = "A+" | "A" | "B" | "C" | "D";

export const EXCHANGES = [
  "Binance",
  "Bybit",
  "OKX",
  "Coinbase",
  "Kraken",
  "MEXC",
  "Bitget",
  "Other",
] as const;

export const EMOTIONS = [
  "calm",
  "confident",
  "fearful",
  "greedy",
  "fomo",
  "revenge",
  "uncertain",
  "excited",
  "anxious",
] as const;

export const MISTAKES = [
  "no_stop_loss",
  "moved_stop",
  "oversized_position",
  "ignored_plan",
  "fomo_entry",
  "revenge_trade",
  "early_exit",
  "late_exit",
  "no_setup",
  "overtrading",
] as const;

export type Exchange = (typeof EXCHANGES)[number];
export type Emotion = (typeof EMOTIONS)[number];
export type Mistake = (typeof MISTAKES)[number];

export interface Trade {
  id: string;
  user_id: string;
  symbol: string;
  trade_type: TradeType;
  exchange: string | null;
  direction: Direction;
  entry_price: number;
  exit_price: number | null;
  quantity: number;
  position_size: number | null;
  leverage: number | null;
  entry_time: string;
  exit_time: string | null;
  stop_loss: number | null;
  take_profit: number | null;
  strategy: string | null;
  setup_quality: SetupQuality | null;
  emotion_before: Emotion | null;
  emotion_after: Emotion | null;
  followed_plan: boolean;
  mistakes: Mistake[] | null;
  notes: string | null;
  chart_image_url: string | null;
  tags: string[] | null;
  pnl: number | null;
  pnl_percent: number | null;
  is_win: boolean | null;
  created_at: string;
  updated_at: string;
}

export function calculatePnL(
  direction: Direction,
  entryPrice: number,
  exitPrice: number,
  quantity: number,
  leverage: number = 1,
): { pnl: number; pnlPercent: number; isWin: boolean } {
  const priceDiff =
    direction === "long" ? exitPrice - entryPrice : entryPrice - exitPrice;
  const pnl = priceDiff * quantity;
  const pnlPercent = (priceDiff / entryPrice) * 100 * leverage;
  const isWin = pnl > 0;
  return { pnl, pnlPercent, isWin };
}

/**
 * Estimates liquidation price for futures positions.
 * Uses a simplified formula: liquidation occurs at ~(100 / leverage)% adverse move.
 * Real exchange formulas account for maintenance margin, funding, etc.
 */
export function estimateLiquidation(
  direction: Direction,
  entryPrice: number,
  leverage: number,
): number {
  if (leverage <= 1) return 0;
  const adversePercent = 1 / leverage;
  return direction === "long"
    ? entryPrice * (1 - adversePercent)
    : entryPrice * (1 + adversePercent);
}

export function formatMistake(m: string): string {
  return m
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
