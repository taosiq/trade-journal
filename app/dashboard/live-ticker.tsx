"use client";

import { useEffect, useState } from "react";

const COINS = [
  { id: "bitcoin", display: "BTC" },
  { id: "ethereum", display: "ETH" },
  { id: "solana", display: "SOL" },
  { id: "binancecoin", display: "BNB" },
  { id: "ripple", display: "XRP" },
  { id: "dogecoin", display: "DOGE" },
  { id: "cardano", display: "ADA" },
  { id: "avalanche-2", display: "AVAX" },
  { id: "chainlink", display: "LINK" },
  { id: "polkadot", display: "DOT" },
];

type PriceData = {
  id: string;
  display: string;
  price: number;
  change: number;
};

export default function LiveTicker() {
  const [prices, setPrices] = useState<PriceData[]>([]);
  const [connected, setConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchPrices() {
      try {
        const ids = COINS.map((c) => c.id).join(",");
        const res = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
        );

        if (!res.ok) {
          if (isMounted) setConnected(false);
          return;
        }

        const data = await res.json();
        if (!isMounted) return;

        const mapped: PriceData[] = COINS.map((c) => ({
          id: c.id,
          display: c.display,
          price: data[c.id]?.usd || 0,
          change: data[c.id]?.usd_24h_change || 0,
        })).filter((p) => p.price > 0);

        setPrices(mapped);
        setConnected(true);
        setLastUpdated(new Date());
      } catch {
        if (isMounted) setConnected(false);
      }
    }

    // Fetch immediately
    fetchPrices();

    // Then refresh every 30 seconds (CoinGecko free tier rate limits)
    const interval = setInterval(fetchPrices, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  if (prices.length === 0) {
    return (
      <div className="border-b border-border/50 bg-black/60">
        <div className="px-6 py-2 ticker-tape text-foreground/40">
          {connected
            ? "LOADING MARKET DATA..."
            : "MARKET FEED OFFLINE — RETRYING..."}
        </div>
      </div>
    );
  }

  // Duplicate the prices array so the marquee loops seamlessly
  const tickerItems = [...prices, ...prices];

  return (
    <div className="border-b border-border/50 bg-black/60 overflow-hidden">
      <div className="flex items-center">
        <div className="flex items-center gap-2 px-4 py-2 border-r border-border/50 flex-shrink-0 bg-black">
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              connected ? "bg-emerald-400 live-dot" : "bg-red-500"
            }`}
          />
          <span className="ticker-tape ticker-large text-foreground/60">
            MARKETS
          </span>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <div className="flex animate-ticker whitespace-nowrap">
            {tickerItems.map((p, i) => {
              const isPositive = p.change >= 0;
              return (
                <div
                  key={`${p.id}-${i}`}
                  className="flex items-center gap-3 px-8 py-3 border-r border-border/30"
                >
                  <span className="ticker-tape ticker-large text-gold">
                    {p.display}
                  </span>
                  <span className="font-mono text-base text-foreground">
                    ${formatPrice(p.price)}
                  </span>
                  <span
                    className={`font-mono text-sm ${
                      isPositive ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {isPositive ? "▲" : "▼"} {Math.abs(p.change).toFixed(2)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {lastUpdated && (
          <div className="hidden md:flex items-center px-3 py-2 border-l border-border/50 flex-shrink-0 bg-black">
            <span className="ticker-tape ticker-large text-foreground/40">
              UPD {lastUpdated.toLocaleTimeString("en-US", { hour12: false })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function formatPrice(price: number): string {
  if (price >= 1000)
    return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (price >= 1) return price.toFixed(2);
  if (price >= 0.01) return price.toFixed(4);
  return price.toFixed(6);
}
