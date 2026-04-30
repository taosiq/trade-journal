import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditTradeForm from "./edit-form";
import type { Trade } from "@/lib/types";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: trade, error } = await supabase
    .from("trades")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !trade) {
    notFound();
  }

  return <EditTradeForm trade={trade as Trade} />;
}
