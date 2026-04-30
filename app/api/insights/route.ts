import { buildTradeContext } from "@/lib/ai-context";
import { calculateDisciplineScore } from "@/lib/discipline";
import { FULL_AUDIT_SYSTEM_PROMPT, groq, MODEL } from "@/lib/groq";
import { createClient } from "@/lib/supabase/server";
import type { Trade } from "@/lib/types";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: trades, error: tradesError } = await supabase
      .from("trades")
      .select("*")
      .order("entry_time", { ascending: false });

    if (tradesError) {
      return NextResponse.json(
        { error: "Failed to fetch trades" },
        { status: 500 },
      );
    }

    const tradeList = (trades || []) as Trade[];

    if (tradeList.length < 3) {
      return NextResponse.json(
        {
          error: "Need at least 3 trades to generate insights",
        },
        { status: 400 },
      );
    }

    const context = buildTradeContext(tradeList);

    const completion = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: FULL_AUDIT_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Analyze this trader's history:\n\n${context}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.6,
      max_tokens: 1500,
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      return NextResponse.json(
        { error: "AI returned empty response" },
        { status: 500 },
      );
    }

    let parsed: {
      pattern_detection: string;
      psychology_reading: string;
      strategy_audit: string;
      action_items: string[];
    };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "AI response was not valid JSON" },
        { status: 500 },
      );
    }

    const closed = tradeList.filter((t) => t.exit_price !== null);
    const wins = closed.filter((t) => t.is_win === true);
    const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : 0;
    const netPnL = closed.reduce((s, t) => s + (Number(t.pnl) || 0), 0);
    const discipline = calculateDisciplineScore(tradeList);

    const { data: saved, error: saveError } = await supabase
      .from("ai_insights")
      .insert({
        user_id: user.id,
        pattern_detection: parsed.pattern_detection,
        psychology_reading: parsed.psychology_reading,
        strategy_audit: parsed.strategy_audit,
        action_items: parsed.action_items,
        trade_count: tradeList.length,
        win_rate: winRate,
        net_pnl: netPnL,
        discipline_score: discipline.score,
        model: MODEL,
      })
      .select()
      .single();

    if (saveError) {
      // Even if save fails, return the insight to the user
      return NextResponse.json({
        ...parsed,
        discipline_score: discipline.score,
        warning: "Insight generated but not saved to history",
      });
    }

    return NextResponse.json({
      ...parsed,
      id: saved.id,
      discipline_score: discipline.score,
      created_at: saved.created_at,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: `Insight generation failed: ${message}` },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("ai_insights")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ insights: data || [] });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: "Missing insight id" },
        { status: 400 },
      );
    }

    const { error } = await supabase
      .from("ai_insights")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
