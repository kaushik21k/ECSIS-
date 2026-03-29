import { calcGrade, calcSGPA } from "./calculations";

export interface PredictionInput {
  ia1?: number;
  ia2?: number;
  ia3?: number;
  previousSgpa?: number;
  skillScore?: number;     // 0–10
  activityPoints?: number; // raw points
  credits?: number;        // typical credits per subject
}

export interface PredictionOutput {
  predictedFinalMarks: number;
  predictedSgpa: number;
  predictedCgpaNextSem: number;
  riskScore: number;          // 0–100 (higher = more at risk)
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
}

export interface PredictionResult {
  prediction: PredictionOutput;
  source: "gemini" | "fallback";
}

/**
 * Predict final exam marks from IA trend.
 * Uses a simple linear extrapolation of IA performance.
 */
function predictFinalFromIATrend(
  ia1: number,
  ia2: number,
  ia3: number
): number {
  // Normalise all IAs to 0-100
  const norm1 = (ia1 / 30) * 100;
  const norm2 = (ia2 / 30) * 100;
  const norm3 = (ia3 / 30) * 100;

  // Weighted average: recent exams carry more weight
  const weightedAvg = 0.2 * norm1 + 0.3 * norm2 + 0.5 * norm3;

  // Regression multiplier (students tend to slightly dip in final)
  const predicted = weightedAvg * 0.95;
  return Math.min(100, Math.round(predicted * 100) / 100);
}

/**
 * Convert predicted final mark + internal to SGPA prediction.
 */
function predictSgpaFromFinalMark(
  predictedFinal: number,
  internalTotal: number,
  credits: number
): number {
  const overall = internalTotal + (predictedFinal / 100) * 75;
  const grade = calcGrade(overall);
  const gp = gradeToPoint(grade);
  // Single subject approximation
  const sgpa = gp; // In a real call, pass all subject marks
  return Math.round(sgpa * 100) / 100;
}

function gradeToPoint(grade: string): number {
  const map: Record<string, number> = { O: 10, "A+": 9, A: 8, "B+": 7, B: 6, F: 0 };
  return map[grade] ?? 0;
}

/**
 * Compute a risk score (0–100, higher = more at risk).
 * Risk factors: low IA scores, declining trend, low skill, low previous SGPA.
 */
function computeRiskScore(
  norm1: number,
  norm2: number,
  norm3: number,
  previousSgpa: number,
  skillScore: number
): number {
  let risk = 0;

  // Low IA3 (model exam) carries heaviest weight
  if (norm3 < 40) risk += 35;
  else if (norm3 < 60) risk += 20;
  else if (norm3 < 75) risk += 8;

  // Declining trend
  const trend = norm3 - norm1;
  if (trend < -20) risk += 20;
  else if (trend < -10) risk += 10;

  // Low previous SGPA
  if (previousSgpa < 5.5) risk += 25;
  else if (previousSgpa < 6.5) risk += 15;
  else if (previousSgpa < 7.5) risk += 5;

  // Low skill score
  if (skillScore < 4) risk += 10;
  else if (skillScore < 6) risk += 5;

  // Low overall IA average
  const avgNorm = (norm1 + norm2 + norm3) / 3;
  if (avgNorm < 50) risk += 10;

  return Math.min(100, Math.round(risk));
}

export function generatePrediction(input: PredictionInput): PredictionOutput {
  const ia1 = input.ia1 ?? 0;
  const ia2 = input.ia2 ?? 0;
  const ia3 = input.ia3 ?? 0;
  const previousSgpa = input.previousSgpa ?? 7.0;
  const skillScore = input.skillScore ?? 5;
  const activityPoints = input.activityPoints ?? 0;

  const norm1 = (ia1 / 30) * 100;
  const norm2 = (ia2 / 30) * 100;
  const norm3 = (ia3 / 30) * 100;

  const predictedFinalMarks = predictFinalFromIATrend(ia1, ia2, ia3);

  // Risk score
  const riskScore = computeRiskScore(norm1, norm2, norm3, previousSgpa, skillScore);
  const riskLevel: PredictionOutput["riskLevel"] =
    riskScore >= 65 ? "HIGH" : riskScore >= 35 ? "MEDIUM" : "LOW";

  // Predicted SGPA for this semester (simplified: based on average overall across subjects)
  // Weight previous SGPA with predicted performance
  const performanceFactor = (norm1 * 0.2 + norm2 * 0.3 + norm3 * 0.5) / 100;
  const rawSgpa = previousSgpa * 0.3 + performanceFactor * 10 * 0.7;
  const predictedSgpa = Math.min(10, Math.max(0, Math.round(rawSgpa * 100) / 100));

  // Predicted CGPA next sem = slight improvement if low risk, slight dip if high risk
  const cgpaAdjustment = riskLevel === "LOW" ? 0.1 : riskLevel === "MEDIUM" ? 0 : -0.1;
  const predictedCgpaNextSem = Math.min(
    10,
    Math.max(0, Math.round((predictedSgpa + cgpaAdjustment) * 100) / 100)
  );

  return {
    predictedFinalMarks,
    predictedSgpa,
    predictedCgpaNextSem,
    riskScore,
    riskLevel,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  }
}

function coercePrediction(candidate: any): PredictionOutput | null {
  if (!candidate || typeof candidate !== "object") return null;

  const predictedFinalMarks = Number(candidate.predictedFinalMarks);
  const predictedSgpa = Number(candidate.predictedSgpa);
  const predictedCgpaNextSem = Number(candidate.predictedCgpaNextSem);
  const riskScore = Number(candidate.riskScore);
  const riskLevelRaw = String(candidate.riskLevel ?? "").toUpperCase();

  if (
    !Number.isFinite(predictedFinalMarks) ||
    !Number.isFinite(predictedSgpa) ||
    !Number.isFinite(predictedCgpaNextSem) ||
    !Number.isFinite(riskScore)
  ) {
    return null;
  }

  const riskLevel: PredictionOutput["riskLevel"] =
    riskLevelRaw === "HIGH" || riskLevelRaw === "MEDIUM" || riskLevelRaw === "LOW"
      ? riskLevelRaw
      : riskScore >= 65
        ? "HIGH"
        : riskScore >= 35
          ? "MEDIUM"
          : "LOW";

  return {
    predictedFinalMarks: Math.round(clamp(predictedFinalMarks, 0, 100) * 100) / 100,
    predictedSgpa: Math.round(clamp(predictedSgpa, 0, 10) * 100) / 100,
    predictedCgpaNextSem: Math.round(clamp(predictedCgpaNextSem, 0, 10) * 100) / 100,
    riskScore: Math.round(clamp(riskScore, 0, 100)),
    riskLevel,
  };
}

async function generatePredictionWithGemini(input: PredictionInput): Promise<PredictionOutput | null> {
  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    "You are a student performance prediction engine.",
    "Given student metrics, estimate:",
    "1) predictedFinalMarks (0-100)",
    "2) predictedSgpa (0-10)",
    "3) predictedCgpaNextSem (0-10)",
    "4) riskScore (0-100, high means at-risk)",
    "5) riskLevel (LOW|MEDIUM|HIGH)",
    "Return ONLY strict JSON with exactly these keys.",
    `Input JSON: ${JSON.stringify(input)}`,
  ].join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          topP: 0.95,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API request failed with status ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts
    ?.map((part: { text?: string }) => part?.text ?? "")
    .join("\n");

  if (!text) return null;

  const json = parseJsonObject(text);
  return coercePrediction(json);
}

export async function generatePredictionAI(input: PredictionInput): Promise<PredictionResult> {
  try {
    const aiPrediction = await generatePredictionWithGemini(input);
    if (aiPrediction) {
      return { prediction: aiPrediction, source: "gemini" };
    }
  } catch {
    // If Gemini fails, continue with deterministic fallback below.
  }

  return { prediction: generatePrediction(input), source: "fallback" };
}
