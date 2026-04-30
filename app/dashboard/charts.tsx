"use client";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { Trade } from "@/lib/types";
import {
  buildEquityCurve,
  buildStrategyBreakdown,
  buildEmotionBreakdown,
  buildExchangeBreakdown,
} from "@/lib/analytics";

const GOLD = "#d4af37";
const GOLD_LIGHT = "#e8c668";
const EMERALD = "#34d399";
const RED = "#f87171";
const PURPLE = "#c084fc";
const BORDER = "#2a2a2a";
const FOREGROUND_DIM = "#6a6a6a";

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    payload: Record<string, unknown>;
  }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-black/95 border border-gold/40 rounded-sm px-4 py-3 backdrop-blur-md">
      <div className="ticker-tape text-gold mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="font-mono text-sm">
          <span className="text-foreground/60 text-xs uppercase">
            {p.name}:{" "}
          </span>
          <span className="text-foreground font-semibold">
            {typeof p.value === "number" ? p.value.toLocaleString() : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Charts({ trades }: { trades: Trade[] }) {
  const equityData = buildEquityCurve(trades);
  const strategyData = buildStrategyBreakdown(trades);
  const emotionData = buildEmotionBreakdown(trades);
  const exchangeData = buildExchangeBreakdown(trades);

  const hasEquityData = equityData.length > 1;
  const hasStrategyData = strategyData.length > 0;
  const hasEmotionData = emotionData.length > 0;
  const hasExchangeData = exchangeData.length > 0;

  if (
    !hasEquityData &&
    !hasStrategyData &&
    !hasEmotionData &&
    !hasExchangeData
  ) {
    return null;
  }

  const finalEquity = equityData[equityData.length - 1]?.cumulative || 0;
  const equityIsPositive = finalEquity >= 0;

  return (
    <div className="space-y-6 mb-10">
      {hasEquityData && (
        <div className="gold-border bg-slate-950/40 rounded-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="ticker-tape text-gold mb-2">EQUITY CURVE</div>
              <h3 className="font-serif text-2xl font-bold">
                Capital{" "}
                <span className="gold-gradient-text italic">over time</span>
              </h3>
            </div>
            <div className="text-right">
              <div className="ticker-tape text-foreground/40 mb-1">CURRENT</div>
              <div
                className={`font-mono text-2xl font-bold ${
                  equityIsPositive ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {equityIsPositive ? "+" : ""}
                {finalEquity.toFixed(2)}
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart
              data={equityData}
              margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={BORDER}
                vertical={false}
              />
              <XAxis
                dataKey="date"
                stroke={FOREGROUND_DIM}
                tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                tickLine={false}
                axisLine={{ stroke: BORDER }}
              />
              <YAxis
                stroke={FOREGROUND_DIM}
                tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                tickLine={false}
                axisLine={{ stroke: BORDER }}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke={BORDER} strokeDasharray="3 3" />
              <Line
                type="monotone"
                dataKey="cumulative"
                name="Cumulative P&L"
                stroke={GOLD}
                strokeWidth={2.5}
                dot={{ fill: GOLD, r: 3 }}
                activeDot={{ r: 6, fill: GOLD_LIGHT, stroke: GOLD }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {hasStrategyData && (
          <div className="gold-border bg-slate-950/40 rounded-sm p-6">
            <div className="ticker-tape text-gold mb-2">PERFORMANCE</div>
            <h3 className="font-serif text-2xl font-bold mb-6">
              P&L by <span className="gold-gradient-text italic">strategy</span>
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={strategyData}
                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={BORDER}
                  vertical={false}
                />
                <XAxis
                  dataKey="strategy"
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 10, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                />
                <YAxis
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "rgba(212,175,55,0.05)" }}
                />
                <ReferenceLine y={0} stroke={BORDER} />
                <Bar dataKey="totalPnL" name="P&L">
                  {strategyData.map((entry, i) => (
                    <Cell key={i} fill={entry.totalPnL >= 0 ? EMERALD : RED} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {hasEmotionData && (
          <div className="gold-border bg-slate-950/40 rounded-sm p-6">
            <div className="ticker-tape text-gold mb-2">PSYCHOLOGY</div>
            <h3 className="font-serif text-2xl font-bold mb-6">
              Win rate by{" "}
              <span className="gold-gradient-text italic">emotion</span>
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={emotionData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={BORDER}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="emotion"
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 10, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                  width={70}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "rgba(212,175,55,0.05)" }}
                />
                <Bar dataKey="winRate" name="Win Rate %">
                  {emotionData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.winRate >= 60
                          ? EMERALD
                          : entry.winRate >= 40
                            ? GOLD
                            : RED
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {hasExchangeData && (
          <div className="gold-border bg-slate-950/40 rounded-sm p-6 lg:col-span-2">
            <div className="ticker-tape text-purple-300 mb-2">VENUES</div>
            <h3 className="font-serif text-2xl font-bold mb-6">
              P&L by <span className="gold-gradient-text italic">exchange</span>
            </h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={exchangeData}
                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={BORDER}
                  vertical={false}
                />
                <XAxis
                  dataKey="exchange"
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                />
                <YAxis
                  stroke={FOREGROUND_DIM}
                  tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                  tickLine={false}
                  axisLine={{ stroke: BORDER }}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "rgba(192,132,252,0.05)" }}
                />
                <ReferenceLine y={0} stroke={BORDER} />
                <Bar dataKey="totalPnL" name="P&L">
                  {exchangeData.map((entry, i) => (
                    <Cell key={i} fill={entry.totalPnL >= 0 ? PURPLE : RED} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
