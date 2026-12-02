# AI Trade Journal

A trading journal for crypto spot and futures traders that turns logged trades into analytics, a Discipline Score and LLM-written coaching.

**Live demo:** [ai-trade-journal-omega.vercel.app](https://ai-trade-journal-omega.vercel.app)

## Features

- **Trade logging.** Record symbol, exchange, direction, entry and exit, size, leverage, stop loss and take profit, setup grade (A+ to D), emotions before and after, mistakes, notes and tags. P&L, P&L % and win/loss are calculated automatically, with an estimated liquidation price for leveraged futures.
- **Analytics dashboard.** Equity curve, and performance broken down by strategy, emotion and exchange (Recharts).
- **Discipline Score (0 to 100).** A composite score built from plan adherence (30), mistake rate (25), stop-loss usage (20), setup quality (15) and emotional control (10). See [`lib/discipline.ts`](lib/discipline.ts).
- **AI Full Audit.** Your trade history is summarised into pre-computed statistics and sent to Llama 3.3 70B on Groq, which returns pattern detection, a psychology reading, a strategy audit and concrete action items. The model only sees computed numbers and is instructed never to invent figures. Reports can be saved and deleted.
- **Charts terminal.** Live prices for 10 major coins (CoinGecko) and a full TradingView chart with EMA, RSI and MACD.
- **Accounts.** Email sign-up and login with Supabase Auth; each user only sees their own trades.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Data and auth | Supabase (PostgreSQL, Auth, `@supabase/ssr`) |
| AI | Groq API, Llama 3.3 70B |
| Charts | Recharts, TradingView widget, CoinGecko API |
| Hosting | Vercel |

## Project structure

```
app/
  api/insights/      AI Full Audit endpoint
  dashboard/         dashboard, trade list, new/edit trade, charts terminal
  login/  signup/    auth pages
lib/
  analytics.ts       equity curve and breakdowns
  discipline.ts      Discipline Score
  ai-context.ts      turns trades into the statistics sent to the LLM
  groq.ts            Groq client and system prompts
  supabase/          browser and server clients
  types.ts           trade model, P&L and liquidation helpers
middleware.ts        refreshes the Supabase session
```

## Running locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   GROQ_API_KEY=your-groq-api-key
   ```

3. Create a `trades` table in Supabase with the columns in [`lib/types.ts`](lib/types.ts), and enable row-level security so users can only read and write their own rows.

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Then open [http://localhost:3000](http://localhost:3000).

## Disclaimer

This is a journaling and self-review tool. Nothing it produces is financial advice.

## License

[MIT](LICENSE)
