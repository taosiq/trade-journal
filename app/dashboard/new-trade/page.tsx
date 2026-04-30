"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  EMOTIONS,
  MISTAKES,
  EXCHANGES,
  formatMistake,
  calculatePnL,
  estimateLiquidation,
  type Direction,
  type TradeType,
  type SetupQuality,
  type Emotion,
  type Mistake,
} from "@/lib/types";

export default function NewTradePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Form state
  const [tradeType, setTradeType] = useState<TradeType>("spot");
  const [exchange, setExchange] = useState<string>("Binance");
  const [symbol, setSymbol] = useState("");
  const [direction, setDirection] = useState<Direction>("long");
  const [entryPrice, setEntryPrice] = useState("");
  const [exitPrice, setExitPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [positionSize, setPositionSize] = useState("");
  const [leverage, setLeverage] = useState("1");
  const [entryTime, setEntryTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [strategy, setStrategy] = useState("");
  const [setupQuality, setSetupQuality] = useState<SetupQuality | "">("");
  const [emotionBefore, setEmotionBefore] = useState<Emotion | "">("");
  const [emotionAfter, setEmotionAfter] = useState<Emotion | "">("");
  const [followedPlan, setFollowedPlan] = useState(true);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");

  // Auto-calculate position size from quantity * entry
  useEffect(() => {
    if (quantity && entryPrice) {
      const calculated = parseFloat(quantity) * parseFloat(entryPrice);
      if (!isNaN(calculated)) {
        setPositionSize(calculated.toFixed(2));
      }
    }
  }, [quantity, entryPrice]);

  // When switching to spot, reset leverage to 1
  useEffect(() => {
    if (tradeType === "spot") {
      setLeverage("1");
    }
  }, [tradeType]);

  // Live P&L preview (accounts for leverage on futures)
  const lev = tradeType === "futures" ? parseFloat(leverage) || 1 : 1;
  const livePnL =
    entryPrice && exitPrice && quantity
      ? calculatePnL(
          direction,
          parseFloat(entryPrice),
          parseFloat(exitPrice),
          parseFloat(quantity),
          lev,
        )
      : null;

  // Liquidation hint (futures only)
  const liquidation =
    tradeType === "futures" && entryPrice && lev > 1
      ? estimateLiquidation(direction, parseFloat(entryPrice), lev)
      : null;

  // Paste image from clipboard
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
          }
        }
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  }

  function toggleMistake(m: Mistake) {
    setMistakes((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("You must be logged in.");
      setLoading(false);
      return;
    }

    let chartImageUrl: string | null = null;
    if (imageFile) {
      const ext = imageFile.name.split(".").pop() || "png";
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("chart-images")
        .upload(path, imageFile);
      if (uploadError) {
        setError("Image upload failed: " + uploadError.message);
        setLoading(false);
        return;
      }
      const { data } = supabase.storage.from("chart-images").getPublicUrl(path);
      chartImageUrl = data.publicUrl;
    }

    let pnlData: { pnl: number; pnlPercent: number; isWin: boolean } | null =
      null;
    if (entryPrice && exitPrice && quantity) {
      pnlData = calculatePnL(
        direction,
        parseFloat(entryPrice),
        parseFloat(exitPrice),
        parseFloat(quantity),
        lev,
      );
    }

    const tagsArray = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const { error: insertError } = await supabase.from("trades").insert({
      user_id: user.id,
      trade_type: tradeType,
      exchange: exchange || null,
      symbol: symbol.toUpperCase(),
      direction,
      entry_price: parseFloat(entryPrice),
      exit_price: exitPrice ? parseFloat(exitPrice) : null,
      quantity: parseFloat(quantity),
      position_size: positionSize ? parseFloat(positionSize) : null,
      leverage: tradeType === "futures" ? parseFloat(leverage) || 1 : null,
      entry_time: new Date(entryTime).toISOString(),
      stop_loss: stopLoss ? parseFloat(stopLoss) : null,
      take_profit: takeProfit ? parseFloat(takeProfit) : null,
      strategy: strategy || null,
      setup_quality: setupQuality || null,
      emotion_before: emotionBefore || null,
      emotion_after: emotionAfter || null,
      followed_plan: followedPlan,
      mistakes: mistakes.length > 0 ? mistakes : null,
      notes: notes || null,
      chart_image_url: chartImageUrl,
      tags: tagsArray.length > 0 ? tagsArray : null,
      pnl: pnlData?.pnl ?? null,
      pnl_percent: pnlData?.pnlPercent ?? null,
      is_win: pnlData?.isWin ?? null,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  // Color theme switches based on trade type
  const accentColor = tradeType === "spot" ? "gold" : "purple";
  const accentBg = tradeType === "spot" ? "bg-gold/5" : "bg-purple-500/5";
  const accentBorder =
    tradeType === "spot" ? "border-gold/30" : "border-purple-500/40";

  return (
    <main className="min-h-screen">
      <div className="border-b border-border/50 bg-black/60 backdrop-blur-md">
        <div className="px-6 py-3 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="ticker-tape text-foreground/60 hover:text-gold transition"
          >
            ← BACK TO TERMINAL
          </Link>
          <div className="ticker-tape text-gold">NEW TRADE ENTRY</div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="mb-10">
          <div className="ticker-tape text-gold mb-3">LOG TRADE</div>
          <h1 className="font-serif text-5xl font-bold mb-2">
            Record your <span className="gold-gradient-text italic">edge</span>
          </h1>
          <div className="gold-divider w-32 mt-6" />
        </div>

        {/* TRADE TYPE TOGGLE — Big and Prominent */}
        <div className="mb-8 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTradeType("spot")}
            className={`py-6 rounded-sm font-mono tracking-wider transition-all ${
              tradeType === "spot"
                ? "bg-gold/15 text-gold border-2 border-gold shadow-[0_0_30px_rgba(212,175,55,0.2)]"
                : "bg-black border-2 border-border text-foreground/40 hover:border-gold/30"
            }`}
          >
            <div className="text-2xl font-serif font-bold mb-1">SPOT</div>
            <div className="ticker-tape opacity-60">CASH · NO LEVERAGE</div>
          </button>
          <button
            type="button"
            onClick={() => setTradeType("futures")}
            className={`py-6 rounded-sm font-mono tracking-wider transition-all ${
              tradeType === "futures"
                ? "bg-purple-500/15 text-purple-300 border-2 border-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.2)]"
                : "bg-black border-2 border-border text-foreground/40 hover:border-purple-500/40"
            }`}
          >
            <div className="text-2xl font-serif font-bold mb-1">FUTURES</div>
            <div className="ticker-tape opacity-60">LEVERAGED · DERIVATIVE</div>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* SECTION: TRADE BASICS */}
          <section
            className={`${accentBg} ${accentBorder} border rounded-sm p-8`}
          >
            <div
              className={`ticker-tape mb-6 ${tradeType === "spot" ? "text-gold" : "text-purple-300"}`}
            >
              01 · TRADE
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  EXCHANGE *
                </label>
                <select
                  value={exchange}
                  onChange={(e) => setExchange(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                >
                  {EXCHANGES.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  SYMBOL *
                </label>
                <input
                  required
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="BTCUSDT"
                />
              </div>

              <div className="md:col-span-2">
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  DIRECTION *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDirection("long")}
                    className={`py-3 rounded-sm font-mono text-sm tracking-wider transition ${
                      direction === "long"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/50"
                        : "bg-black border border-border text-foreground/50 hover:border-foreground/30"
                    }`}
                  >
                    LONG ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection("short")}
                    className={`py-3 rounded-sm font-mono text-sm tracking-wider transition ${
                      direction === "short"
                        ? "bg-red-500/20 text-red-400 border border-red-500/50"
                        : "bg-black border border-border text-foreground/50 hover:border-foreground/30"
                    }`}
                  >
                    SHORT ↓
                  </button>
                </div>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  ENTRY PRICE *
                </label>
                <input
                  required
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  EXIT PRICE
                </label>
                <input
                  type="number"
                  step="any"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="Leave empty if open"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  QUANTITY *
                  <span className="text-foreground/30 normal-case ml-2">
                    (units)
                  </span>
                </label>
                <input
                  required
                  type="number"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  POSITION SIZE
                  <span className="text-foreground/30 normal-case ml-2">
                    (USD value)
                  </span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={positionSize}
                  onChange={(e) => setPositionSize(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="Auto-calculated"
                />
              </div>

              {/* LEVERAGE — Only for Futures */}
              {tradeType === "futures" && (
                <div className="md:col-span-2">
                  <label className="ticker-tape text-purple-300 mb-2 block">
                    LEVERAGE *
                    <span className="text-foreground/30 normal-case ml-2">
                      ({leverage}x — risk multiplier)
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {[1, 2, 3, 5, 10, 20, 50, 100].map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => setLeverage(l.toString())}
                        className={`px-4 py-2 rounded-sm font-mono text-sm transition ${
                          parseFloat(leverage) === l
                            ? "bg-purple-500/30 text-purple-200 border border-purple-400"
                            : "bg-black border border-border text-foreground/50 hover:border-purple-500/40"
                        }`}
                      >
                        {l}x
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    value={leverage}
                    onChange={(e) => setLeverage(e.target.value)}
                    className="w-full px-4 py-3 bg-black border border-border focus:border-purple-400 focus:outline-none rounded-sm font-mono text-sm"
                    placeholder="Custom leverage"
                  />
                </div>
              )}

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  ENTRY TIME *
                </label>
                <input
                  required
                  type="datetime-local"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  STOP LOSS
                </label>
                <input
                  type="number"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="0.00"
                />
              </div>

              <div className="md:col-span-2">
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  TAKE PROFIT
                </label>
                <input
                  type="number"
                  step="any"
                  value={takeProfit}
                  onChange={(e) => setTakeProfit(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Liquidation hint for futures */}
            {liquidation && (
              <div className="mt-6 p-4 bg-red-950/30 border border-red-900/50 rounded-sm">
                <div className="ticker-tape text-red-400 mb-2">
                  ⚠ ESTIMATED LIQUIDATION PRICE
                </div>
                <div className="font-mono text-2xl font-bold text-red-400">
                  {liquidation.toFixed(2)}
                </div>
                <div className="ticker-tape text-foreground/40 mt-1">
                  APPROXIMATE · ACTUAL VARIES BY EXCHANGE FEES & MARGIN
                </div>
              </div>
            )}

            {/* Live P&L preview */}
            {livePnL && (
              <div className="mt-4 p-4 bg-black/60 border border-gold/30 rounded-sm">
                <div className="ticker-tape text-gold mb-2">
                  LIVE P&L PREVIEW
                </div>
                <div className="flex items-baseline gap-4">
                  <span
                    className={`font-mono text-3xl font-bold ${
                      livePnL.isWin ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    {livePnL.isWin ? "+" : ""}
                    {livePnL.pnl.toFixed(2)}
                  </span>
                  <span
                    className={`font-mono text-lg ${
                      livePnL.isWin ? "text-emerald-400/70" : "text-red-400/70"
                    }`}
                  >
                    ({livePnL.pnlPercent > 0 ? "+" : ""}
                    {livePnL.pnlPercent.toFixed(2)}%
                    {tradeType === "futures" && lev > 1 ? ` · ${lev}x lev` : ""}
                    )
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* SECTION: STRATEGY */}
          <section className="bg-slate-950/40 gold-border rounded-sm p-8">
            <div className="ticker-tape text-gold mb-6">02 · STRATEGY</div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  STRATEGY NAME
                </label>
                <input
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="e.g. Breakout, Reversal, Trend"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  SETUP QUALITY
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {(["A+", "A", "B", "C", "D"] as SetupQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        setSetupQuality(setupQuality === q ? "" : q)
                      }
                      className={`py-3 rounded-sm font-mono text-sm transition ${
                        setupQuality === q
                          ? "bg-gold text-ink font-bold"
                          : "bg-black border border-border text-foreground/50 hover:border-gold/40"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION: PSYCHOLOGY */}
          <section className="bg-slate-950/40 gold-border rounded-sm p-8">
            <div className="ticker-tape text-gold mb-6">03 · PSYCHOLOGY</div>

            <div className="space-y-6">
              <div>
                <label className="ticker-tape text-foreground/60 mb-3 block">
                  EMOTION BEFORE TRADE
                </label>
                <div className="flex flex-wrap gap-2">
                  {EMOTIONS.map((emo) => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() =>
                        setEmotionBefore(emotionBefore === emo ? "" : emo)
                      }
                      className={`px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider transition ${
                        emotionBefore === emo
                          ? "bg-gold text-ink font-bold"
                          : "bg-black border border-border text-foreground/60 hover:border-gold/40"
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-3 block">
                  EMOTION AFTER TRADE
                </label>
                <div className="flex flex-wrap gap-2">
                  {EMOTIONS.map((emo) => (
                    <button
                      key={emo}
                      type="button"
                      onClick={() =>
                        setEmotionAfter(emotionAfter === emo ? "" : emo)
                      }
                      className={`px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider transition ${
                        emotionAfter === emo
                          ? "bg-gold text-ink font-bold"
                          : "bg-black border border-border text-foreground/60 hover:border-gold/40"
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-3 block">
                  DID YOU FOLLOW YOUR PLAN?
                </label>
                <div className="grid grid-cols-2 gap-2 max-w-sm">
                  <button
                    type="button"
                    onClick={() => setFollowedPlan(true)}
                    className={`py-3 rounded-sm font-mono text-sm tracking-wider transition ${
                      followedPlan
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/50"
                        : "bg-black border border-border text-foreground/50"
                    }`}
                  >
                    YES ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => setFollowedPlan(false)}
                    className={`py-3 rounded-sm font-mono text-sm tracking-wider transition ${
                      !followedPlan
                        ? "bg-red-500/20 text-red-400 border border-red-500/50"
                        : "bg-black border border-border text-foreground/50"
                    }`}
                  >
                    NO ✗
                  </button>
                </div>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-3 block">
                  MISTAKES MADE (SELECT ALL THAT APPLY)
                </label>
                <div className="flex flex-wrap gap-2">
                  {MISTAKES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMistake(m)}
                      className={`px-4 py-2 rounded-sm font-mono text-xs uppercase tracking-wider transition ${
                        mistakes.includes(m)
                          ? "bg-red-500/20 text-red-400 border border-red-500/50"
                          : "bg-black border border-border text-foreground/60 hover:border-red-500/30"
                      }`}
                    >
                      {formatMistake(m)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION: EVIDENCE */}
          <section className="bg-slate-950/40 gold-border rounded-sm p-8">
            <div className="ticker-tape text-gold mb-6">04 · EVIDENCE</div>

            <div className="space-y-6">
              <div>
                <label className="ticker-tape text-foreground/60 mb-3 block">
                  CHART SCREENSHOT
                </label>
                <div className="border-2 border-dashed border-border rounded-sm p-8 text-center hover:border-gold/40 transition">
                  {imagePreview ? (
                    <div className="space-y-3">
                      <img
                        src={imagePreview}
                        alt="Chart preview"
                        className="max-h-96 mx-auto rounded-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setImageFile(null);
                        }}
                        className="ticker-tape text-red-400 hover:text-red-300"
                      >
                        REMOVE
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="ticker-tape text-foreground/40 mb-3">
                        PASTE FROM CLIPBOARD (CTRL+V) OR UPLOAD
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="block mx-auto text-sm text-foreground/60 file:mr-4 file:py-2 file:px-4 file:rounded-sm file:border-0 file:bg-gold file:text-ink file:font-mono file:text-xs file:tracking-wider file:cursor-pointer hover:file:bg-gold-light"
                      />
                    </>
                  )}
                </div>
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  NOTES
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm text-sm resize-none"
                  placeholder="What did you see? What was the thesis? What would you do differently?"
                />
              </div>

              <div>
                <label className="ticker-tape text-foreground/60 mb-2 block">
                  TAGS (COMMA-SEPARATED)
                </label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm"
                  placeholder="e.g. morning, earnings, breakout"
                />
              </div>
            </div>
          </section>

          {error && (
            <div className="px-4 py-3 border border-red-900/50 bg-red-950/30 text-red-400 text-sm rounded-sm font-mono">
              {error}
            </div>
          )}

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-4 bg-gold text-ink font-semibold rounded-sm hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all disabled:opacity-50 tracking-wider"
            >
              {loading ? "SAVING TRADE..." : "SAVE TRADE →"}
            </button>
            <Link
              href="/dashboard"
              className="px-8 py-4 gold-border rounded-sm hover:bg-gold/5 transition tracking-wider flex items-center"
            >
              CANCEL
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
