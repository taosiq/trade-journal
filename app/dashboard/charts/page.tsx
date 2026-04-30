import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import LiveTicker from "../live-ticker";
import LogoutButton from "../logout-button";
import NavBar from "../nav-bar";
import ChartsClient from "./charts-client";

export default async function ChartsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen flex flex-col">
      <div className="border-b border-border/50 bg-black/60 backdrop-blur-md">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-gold live-dot" />
              <span className="ticker-tape text-gold">
                CHART TERMINAL · LIVE
              </span>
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

      <ChartsClient />

      <footer className="border-t border-border/50 mt-2">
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
