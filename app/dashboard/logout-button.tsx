"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="ticker-tape text-foreground/60 hover:text-gold border border-border hover:border-gold/50 px-3 py-1.5 rounded-sm transition"
    >
      EXIT →
    </button>
  );
}
