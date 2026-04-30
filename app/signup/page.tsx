"use client";

import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="ticker-tape text-foreground/40 hover:text-gold transition mb-8 block text-center"
        >
          ← BACK
        </Link>

        <div className="terminal-glow bg-slate-950/80 backdrop-blur-md gold-border p-10 rounded-sm">
          <div className="text-center mb-8">
            <div className="ticker-tape text-gold mb-3">NEW ACCOUNT</div>
            <h1 className="font-serif text-4xl font-bold">
              Open your{" "}
              <span className="gold-gradient-text italic">ledger</span>
            </h1>
            <div className="gold-divider w-24 mx-auto mt-6" />
          </div>

          <form onSubmit={handleSignup} className="space-y-5">
            <div>
              <label className="ticker-tape text-foreground/60 mb-2 block">
                EMAIL
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm transition"
                placeholder="trader@firm.com"
              />
            </div>

            <div>
              <label className="ticker-tape text-foreground/60 mb-2 block">
                PASSWORD
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-black border border-border focus:border-gold focus:outline-none rounded-sm font-mono text-sm transition"
                placeholder="••••••••"
              />
              <p className="ticker-tape text-foreground/30 mt-2">
                MIN · 6 · CHARACTERS
              </p>
            </div>

            {error && (
              <div className="px-4 py-3 border border-red-900/50 bg-red-950/30 text-red-400 text-sm rounded-sm font-mono">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gold text-ink font-semibold rounded-sm hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed tracking-wider"
            >
              {loading ? "OPENING ACCOUNT..." : "OPEN ACCOUNT →"}
            </button>
          </form>

          <div className="gold-divider my-8" />

          <p className="text-center text-sm text-foreground/50">
            Already trading?{" "}
            <Link
              href="/login"
              className="text-gold hover:text-gold-light transition"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
