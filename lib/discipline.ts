import type { Trade } from "./types";

/**
 * Discipline Score (0-100): A composite measure of trading discipline.
 *
 * Components:
 * - Plan adherence (30 pts): % of trades where followed_plan = true
 * - Mistake rate (25 pts): inverse of mistakes-per-trade ratio
 * - Risk management (20 pts): % of trades with stop_loss set
 * - Setup quality (15 pts): weighted avg of A+/A/B/C/D grades
 * - Emotional control (10 pts): % of trades NOT entered fomo/revenge/greedy
 */
export function calculateDisciplineScore(trades: Trade[]): {
  score: number;
  grade: string;
  breakdown: { label: string; score: number; max: number }[];
} {
  if (trades.length === 0) {
    return {
      score: 0,
      grade: "—",
      breakdown: [],
    };
  }

  const closed = trades.filter((t) => t.exit_price !== null);

  // 1. Plan adherence (30 pts)
  const planFollowed = trades.filter((t) => t.followed_plan).length;
  const planScore = (planFollowed / trades.length) * 30;

  // 2. Mistake rate (25 pts) — fewer mistakes = higher score
  const totalMistakes = trades.reduce(
    (sum, t) => sum + (t.mistakes?.length || 0),
    0,
  );
  const avgMistakesPerTrade = totalMistakes / trades.length;
  // 0 mistakes/trade = 25, 2+ mistakes/trade = 0
  const mistakeScore = Math.max(0, 25 - avgMistakesPerTrade * 12.5);

  // 3. Risk management (20 pts) — % with stop_loss
  const withStops = trades.filter((t) => t.stop_loss !== null).length;
  const stopScore = (withStops / trades.length) * 20;

  // 4. Setup quality (15 pts) — A+=15, A=12, B=9, C=5, D=0
  const setupValues: Record<string, number> = {
    "A+": 15,
    A: 12,
    B: 9,
    C: 5,
    D: 0,
  };
  const ratedTrades = trades.filter((t) => t.setup_quality);
  const setupScore =
    ratedTrades.length > 0
      ? ratedTrades.reduce(
          (sum, t) => sum + (setupValues[t.setup_quality!] || 0),
          0,
        ) / ratedTrades.length
      : 7; // neutral if untracked

  // 5. Emotional control (10 pts)
  const badEmotions = ["fomo", "revenge", "greedy"];
  const emotionalTrades = trades.filter(
    (t) => t.emotion_before && badEmotions.includes(t.emotion_before),
  ).length;
  const calmRate = 1 - emotionalTrades / trades.length;
  const emotionScore = calmRate * 10;

  const score = Math.round(
    planScore + mistakeScore + stopScore + setupScore + emotionScore,
  );

  let grade = "F";
  if (score >= 90) grade = "A+";
  else if (score >= 80) grade = "A";
  else if (score >= 70) grade = "B";
  else if (score >= 60) grade = "C";
  else if (score >= 50) grade = "D";

  return {
    score,
    grade,
    breakdown: [
      { label: "PLAN ADHERENCE", score: Math.round(planScore), max: 30 },
      { label: "MISTAKE CONTROL", score: Math.round(mistakeScore), max: 25 },
      { label: "RISK MANAGEMENT", score: Math.round(stopScore), max: 20 },
      { label: "SETUP QUALITY", score: Math.round(setupScore), max: 15 },
      { label: "EMOTIONAL CONTROL", score: Math.round(emotionScore), max: 10 },
    ],
  };
}
