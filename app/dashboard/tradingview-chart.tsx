"use client";

import { useEffect, useRef } from "react";

interface Props {
  height?: string;
  defaultSymbol?: string;
  defaultInterval?: string;
}

export default function TradingViewChart({
  height = "calc(100vh - 200px)",
  defaultSymbol = "BINANCE:BTCUSDT",
  defaultInterval = "60",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.type = "text/javascript";
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: defaultSymbol,
      interval: defaultInterval,
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      enable_publishing: false,
      hide_top_toolbar: false,
      hide_legend: false,
      hide_side_toolbar: false,
      withdateranges: true,
      range: "1M",
      allow_symbol_change: true,
      details: true,
      hotlist: true,
      calendar: false,
      studies: ["STD;EMA", "STD;RSI", "STD;MACD"],
      backgroundColor: "rgba(10, 10, 10, 1)",
      gridColor: "rgba(42, 42, 42, 0.5)",
      support_host: "https://www.tradingview.com",
    });

    containerRef.current.appendChild(script);
  }, [defaultSymbol, defaultInterval]);

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container w-full h-full"
      style={{ height, width: "100%", minHeight: "600px" }}
    />
  );
}