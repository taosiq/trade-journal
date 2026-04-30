"use client";

import { useState } from "react";
import TradingViewChart from "../tradingview-chart";

type Exchange = "BINANCE" | "BYBIT";
type MarketType = "SPOT" | "FUTURES";

type ExchangeConfig = {
  name: string;
  accentColor: string;
};

const EXCHANGE_CONFIG: Record<Exchange, ExchangeConfig> = {
  BINANCE: { name: "Binance", accentColor: "#f3ba2f" },
  BYBIT: { name: "Bybit", accentColor: "#f7a600" },
};

function buildSymbol(
  exchange: Exchange,
  market: MarketType,
  base: string = "BTCUSDT",
): string {
  if (market === "FUTURES") return `${exchange}:${base}.P`;
  return `${exchange}:${base}`;
}

export default function ChartsClient() {
  const [exchange, setExchange] = useState<Exchange>("BINANCE");
  const [market, setMarket] = useState<MarketType>("SPOT");

  const config = EXCHANGE_CONFIG[exchange];
  const symbol = buildSymbol(exchange, market);
  const chartKey = `${exchange}-${market}`;
  const isFutures = market === "FUTURES";

  return (
    <div className="flex-1 px-6 py-5 flex flex-col">
      {/* HEADER — compact title row */}
      <div className="mb-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="ticker-tape text-gold mb-1">LIVE MARKET TERMINAL</div>
          <h1 className="font-serif text-2xl font-bold">
            Trade <span className="gold-gradient-text italic">anywhere</span>
          </h1>
        </div>
        <div className="text-right">
          <div className="ticker-tape text-foreground/30">
            POWERED BY TRADINGVIEW
          </div>
        </div>
      </div>

      {/* UNIFIED CONTROL BAR — exchange + market + symbol all in one row */}
      <div className="mb-4 bg-black/60 border border-border rounded-sm flex flex-wrap items-stretch overflow-hidden">
        {/* Exchange segment */}
        <div className="flex items-stretch border-r border-border">
          <div className="px-4 py-3 bg-black border-r border-border/50 flex items-center">
            <span className="ticker-tape text-foreground/50">EXCHANGE</span>
          </div>
          <div className="flex">
            {(Object.keys(EXCHANGE_CONFIG) as Exchange[]).map((ex) => {
              const cfg = EXCHANGE_CONFIG[ex];
              const isActive = exchange === ex;
              return (
                <button
                  key={ex}
                  onClick={() => setExchange(ex)}
                  className="relative px-5 py-3 ticker-tape font-semibold transition-all hover:bg-foreground/5"
                  style={
                    isActive
                      ? {
                          color: cfg.accentColor,
                          backgroundColor: `${cfg.accentColor}12`,
                        }
                      : { color: "rgba(245,245,240,0.4)" }
                  }
                >
                  <div className="flex items-center gap-2">
                    {isActive && (
                      <span
                        className="w-1.5 h-1.5 rounded-full live-dot"
                        style={{ backgroundColor: cfg.accentColor }}
                      />
                    )}
                    {cfg.name.toUpperCase()}
                  </div>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-0.5"
                      style={{ backgroundColor: cfg.accentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Market type segment */}
        <div className="flex items-stretch border-r border-border">
          <div className="px-4 py-3 bg-black border-r border-border/50 flex items-center">
            <span className="ticker-tape text-foreground/50">MARKET</span>
          </div>
          <div className="flex">
            <button
              onClick={() => setMarket("SPOT")}
              className={`relative px-5 py-3 ticker-tape font-semibold transition-all hover:bg-foreground/5 ${
                market === "SPOT"
                  ? "text-gold bg-gold/10"
                  : "text-foreground/40"
              }`}
            >
              SPOT
              {market === "SPOT" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
              )}
            </button>
            <button
              onClick={() => setMarket("FUTURES")}
              className={`relative px-5 py-3 ticker-tape font-semibold transition-all hover:bg-foreground/5 ${
                market === "FUTURES"
                  ? "text-purple-300 bg-purple-500/10"
                  : "text-foreground/40"
              }`}
            >
              FUTURES <span className="opacity-60">(USDT-M)</span>
              {market === "FUTURES" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-400" />
              )}
            </button>
          </div>
        </div>

        {/* Active symbol display — fills remaining space */}
        <div className="flex-1 flex items-center justify-between px-5 py-3 min-w-[200px]">
          <div className="flex items-center gap-3">
            <div
              className="w-2 h-2 rounded-full live-dot"
              style={{ backgroundColor: config.accentColor }}
            />
            <span className="ticker-tape text-foreground/40">VIEWING</span>
            <span className="font-mono text-sm font-semibold text-foreground">
              {symbol}
            </span>
          </div>
          <div
            className={`hidden md:flex ticker-tape ${isFutures ? "text-purple-300" : "text-gold"}`}
          >
            {isFutures ? "⚡ LEVERAGED" : "💵 CASH"}
          </div>
        </div>
      </div>

      {/* The big chart — generous height */}
      <div
        className="gold-border bg-slate-950/40 rounded-sm p-2"
        style={{ height: "85vh", minHeight: "750px" }}
      >
        <TradingViewChart key={chartKey} defaultSymbol={symbol} height="100%" />
      </div>
    </div>
  );
}
