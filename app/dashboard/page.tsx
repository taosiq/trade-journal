import { createClient } from "@/lib/supabase/server";
import type { Trade } from "@/lib/types";
import { redirect } from "next/navigation";
import DashboardClient from "./dashboard-client";
import LiveTicker from "./live-ticker";
import LogoutButton from "./logout-button";
import NavBar from "./nav-bar";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: trades } = await supabase
    .from("trades")
    .select("*")
    .order("entry_time", { ascending: false });

  const tradesList = (trades || []) as Trade[];

  return (
    <main className="min-h-screen">
      <div className="border-b border-border/50 bg-black/60 backdrop-blur-md">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-gold live-dot" />
              <span className="ticker-tape text-gold">TERMINAL · LIVE</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-foreground/60 font-mono hidden md:inline">
              {user.email}
            </span>
            <LogoutButton />
          </div>
        </div>
      </div>

      <LiveTicker />
      <NavBar />

      <DashboardClient trades={tradesList} />

      <footer className="border-t border-border/50 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="ticker-tape text-foreground/30">AI TRADE JOURNAL</div>
          <div className="ticker-tape text-foreground/30">
            CAPITAL · DISCIPLINE · EDGE
          </div>
        </div>
      </footer>
    </main>
  );
}
