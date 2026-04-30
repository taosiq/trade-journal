"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Trade } from "@/lib/types";

export default function TradesList({ trades }: { trades: Trade[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Trade | null>(null);
  const router = useRouter();

  async function handleDelete(trade: Trade) {
    setDeletingId(trade.id);
    const supabase = createClient();

    // Delete chart image from storage if it exists
    if (trade.chart_image_url) {
      try {
        const url = new URL(trade.chart_image_url);
        const parts = url.pathname.split("/chart-images/");
        if (parts[1]) {
          await supabase.storage.from("chart-images").remove([parts[1]]);
        }
      } catch {
        // If image deletion fails, still proceed with trade deletion
      }
    }

    const { error } = await supabase.from("trades").delete().eq("id", trade.id);

    if (error) {
      alert("Failed to delete: " + error.message);
      setDeletingId(null);
      return;
    }

    setConfirmDelete(null);
    setDeletingId(null);
    router.refresh();
  }

  return (
    <>
      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          onClick={() => setConfirmDelete(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-950 gold-border rounded-sm p-8 max-w-md w-full"
          >
            <div className="ticker-tape text-red-400 mb-3">
              ⚠ CONFIRM DELETION
            </div>
            <h3 className="font-serif text-2xl font-bold mb-3">
              Delete this trade?
            </h3>
            <p className="text-foreground/60 mb-6 text-sm">
              You&apos;re about to delete{" "}
              <span className="font-mono text-gold">
                {confirmDelete.symbol}
              </span>{" "}
              ({confirmDelete.direction.toUpperCase()}) from{" "}
              <span className="font-mono text-foreground/80">
                {new Date(confirmDelete.entry_time).toLocaleDateString(
                  "en-US",
                  {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  },
                )}
              </span>
              . This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deletingId !== null}
                className="flex-1 py-3 gold-border rounded-sm hover:bg-gold/5 transition ticker-tape disabled:opacity-50"
              >
                CANCEL
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={deletingId !== null}
                className="flex-1 py-3 bg-red-500/20 text-red-400 border border-red-500/50 rounded-sm hover:bg-red-500/30 transition ticker-tape disabled:opacity-50"
              >
                {deletingId ? "DELETING..." : "DELETE TRADE"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-2xl font-bold">
            Recent <span className="gold-gradient-text italic">Trades</span>
          </h2>
          <div className="ticker-tape text-foreground/40">
            {trades.length} TOTAL
          </div>
        </div>

        <div className="overflow-hidden gold-border rounded-sm">
          <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-black/60 border-b border-border ticker-tape text-foreground/40">
            <div className="col-span-2">SYMBOL</div>
            <div className="col-span-1">TYPE</div>
            <div className="col-span-1 text-center">DIR</div>
            <div className="col-span-2 text-right">ENTRY</div>
            <div className="col-span-2 text-right">EXIT</div>
            <div className="col-span-2 text-right">P&L</div>
            <div className="col-span-1">DATE</div>
            <div className="col-span-1 text-right">STATUS</div>
          </div>

          {trades.map((trade) => {
            const isOpen = trade.exit_price === null;
            const isWin = trade.is_win === true;
            const isExpanded = expanded === trade.id;
            const isFutures = trade.trade_type === "futures";

            return (
              <div
                key={trade.id}
                className="border-b border-border/50 last:border-b-0"
              >
                <button
                  onClick={() => setExpanded(isExpanded ? null : trade.id)}
                  className="w-full grid grid-cols-12 gap-4 px-4 py-4 bg-slate-950/30 hover:bg-slate-950/60 transition text-left items-center"
                >
                  <div className="col-span-2">
                    <div className="font-mono font-semibold text-gold">
                      {trade.symbol}
                    </div>
                    {trade.exchange && (
                      <div className="ticker-tape text-foreground/40 mt-0.5">
                        {trade.exchange}
                      </div>
                    )}
                  </div>
                  <div className="col-span-1">
                    <span
                      className={`font-mono text-xs px-2 py-1 rounded-sm ${isFutures ? "bg-purple-500/15 text-purple-300" : "bg-gold/15 text-gold"}`}
                    >
                      {isFutures ? `${trade.leverage || 1}x` : "SPOT"}
                    </span>
                  </div>
                  <div className="col-span-1 text-center">
                    <span
                      className={`font-mono text-xs px-2 py-1 rounded-sm ${trade.direction === "long" ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}
                    >
                      {trade.direction === "long" ? "↑ L" : "↓ S"}
                    </span>
                  </div>
                  <div className="col-span-2 text-right font-mono text-sm">
                    {Number(trade.entry_price).toLocaleString()}
                  </div>
                  <div className="col-span-2 text-right font-mono text-sm">
                    {trade.exit_price !== null
                      ? Number(trade.exit_price).toLocaleString()
                      : "—"}
                  </div>
                  <div className="col-span-2 text-right">
                    {trade.pnl !== null ? (
                      <span
                        className={`font-mono font-semibold ${isWin ? "text-emerald-400" : "text-red-400"}`}
                      >
                        {isWin ? "+" : ""}
                        {Number(trade.pnl).toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-foreground/30">—</span>
                    )}
                  </div>
                  <div className="col-span-1 font-mono text-xs text-foreground/60">
                    {new Date(trade.entry_time).toLocaleDateString("en-US", {
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </div>
                  <div className="col-span-1 text-right">
                    {isOpen ? (
                      <span className="ticker-tape text-gold">OPEN</span>
                    ) : isWin ? (
                      <span className="ticker-tape text-emerald-400">WIN</span>
                    ) : (
                      <span className="ticker-tape text-red-400">LOSS</span>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 py-6 bg-black/60 border-t border-border/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="space-y-3 text-sm">
                        {trade.strategy && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              STRATEGY
                            </span>
                            <span className="font-mono">{trade.strategy}</span>
                          </div>
                        )}
                        {trade.setup_quality && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              SETUP
                            </span>
                            <span className="font-mono text-gold">
                              {trade.setup_quality}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="ticker-tape text-foreground/40">
                            QUANTITY
                          </span>
                          <span className="font-mono">
                            {Number(trade.quantity).toLocaleString()}
                          </span>
                        </div>
                        {trade.position_size && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              POSITION SIZE
                            </span>
                            <span className="font-mono">
                              ${Number(trade.position_size).toLocaleString()}
                            </span>
                          </div>
                        )}
                        {isFutures && trade.leverage && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              LEVERAGE
                            </span>
                            <span className="font-mono text-purple-300">
                              {trade.leverage}x
                            </span>
                          </div>
                        )}
                        {trade.stop_loss && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              STOP
                            </span>
                            <span className="font-mono">
                              {Number(trade.stop_loss).toLocaleString()}
                            </span>
                          </div>
                        )}
                        {trade.take_profit && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              TARGET
                            </span>
                            <span className="font-mono">
                              {Number(trade.take_profit).toLocaleString()}
                            </span>
                          </div>
                        )}
                        {trade.emotion_before && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              EMOTION BEFORE
                            </span>
                            <span className="font-mono uppercase text-xs">
                              {trade.emotion_before}
                            </span>
                          </div>
                        )}
                        {trade.emotion_after && (
                          <div className="flex justify-between">
                            <span className="ticker-tape text-foreground/40">
                              EMOTION AFTER
                            </span>
                            <span className="font-mono uppercase text-xs">
                              {trade.emotion_after}
                            </span>
                          </div>
                        )}
                        {trade.mistakes && trade.mistakes.length > 0 && (
                          <div>
                            <div className="ticker-tape text-foreground/40 mb-2">
                              MISTAKES
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {trade.mistakes.map((m) => (
                                <span
                                  key={m}
                                  className="px-2 py-1 bg-red-500/10 text-red-400 text-xs font-mono rounded-sm"
                                >
                                  {m.replace(/_/g, " ").toUpperCase()}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {trade.notes && (
                          <div>
                            <div className="ticker-tape text-foreground/40 mb-2">
                              NOTES
                            </div>
                            <p className="text-sm text-foreground/80">
                              {trade.notes}
                            </p>
                          </div>
                        )}
                      </div>
                      {trade.chart_image_url && (
                        <div>
                          <div className="ticker-tape text-foreground/40 mb-2">
                            CHART
                          </div>
                          <img
                            src={trade.chart_image_url}
                            alt="Trade chart"
                            className="w-full rounded-sm border border-border"
                          />
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3 pt-4 border-t border-border/50">
                      <Link
                        href={`/dashboard/edit-trade/${trade.id}`}
                        className="px-5 py-2 ticker-tape gold-border rounded-sm hover:bg-gold/5 transition"
                      >
                        ✎ EDIT TRADE
                      </Link>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(trade);
                        }}
                        className="px-5 py-2 ticker-tape border border-red-500/40 text-red-400 rounded-sm hover:bg-red-500/10 transition"
                      >
                        ✗ DELETE TRADE
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
