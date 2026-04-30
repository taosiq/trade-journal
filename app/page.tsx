import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-6">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight">
          AI Trade Journal
        </h1>
        <p className="text-lg text-slate-400 mb-10 leading-relaxed">
          Log your trades. Detect your patterns. Get AI-powered feedback on the
          mistakes losing you money.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="px-6 py-3 bg-white text-slate-900 rounded-lg font-medium hover:bg-slate-200 transition"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="px-6 py-3 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition"
          >
            Sign Up Free
          </Link>
        </div>
      </div>
    </main>
  );
}
