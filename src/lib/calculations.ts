// ─── Grade & Mark Calculations ────────────────────────────────────────────────

/**
 * Best two of IA1, IA2 (each out of 30) → scaled to 15, plus IA3 out of 30 → scaled to 10
 * Internal = (best2IA / 60) * 15 + (ia3 / 30) * 10  = max 25
 */
export function calcInternalTotal(ia1: number, ia2: number, ia3: number): number {
  const best2 = [ia1, ia2].sort((a, b) => b - a).slice(0, 2).reduce((s, v) => s + v, 0);
  const internalFromIA = (best2 / 60) * 15;
  const internalFromModel = (ia3 / 30) * 10;
  return Math.round((internalFromIA + internalFromModel) * 100) / 100;
}

/**
 * Overall = internalTotal (25) + finalExam scaled to 75
 */
export function calcOverallTotal(internalTotal: number, finalExam: number): number {
  const overall = internalTotal + (finalExam / 100) * 75;
  return Math.round(overall * 100) / 100;
}

/**
 * Grade based on overall (out of 100)
 */
export function calcGrade(overall: number): string {
  if (overall >= 91) return "O";
  if (overall >= 81) return "A+";
  if (overall >= 71) return "A";
  if (overall >= 61) return "B+";
  if (overall >= 50) return "B";
  return "F";
}

/**
 * Grade to grade point map (Anna University style)
 */
export function gradeToPoint(grade: string): number {
  const map: Record<string, number> = { O: 10, "A+": 9, A: 8, "B+": 7, B: 6, F: 0 };
  return map[grade] ?? 0;
}

/**
 * SGPA = sum(credits * gradePoints) / sum(credits)
 */
export function calcSGPA(
  marks: { overallTotal: number | null; credits: number }[]
): number {
  let totalCredits = 0;
  let weightedPoints = 0;
  for (const m of marks) {
    const overall = m.overallTotal ?? 0;
    const grade = calcGrade(overall);
    const gp = gradeToPoint(grade);
    weightedPoints += gp * m.credits;
    totalCredits += m.credits;
  }
  if (totalCredits === 0) return 0;
  return Math.round((weightedPoints / totalCredits) * 100) / 100;
}

/**
 * Cumulative CGPA across all semesters
 */
export function calcCGPA(sgpaList: number[]): number {
  if (sgpaList.length === 0) return 0;
  const avg = sgpaList.reduce((a, b) => a + b, 0) / sgpaList.length;
  return Math.round(avg * 100) / 100;
}

// ─── Soft Skill Score ────────────────────────────────────────────────────────

export function calcSoftSkillScore(
  communication: number,
  teamwork: number,
  leadership: number,
  problemSolving: number
): number {
  return Math.round(((communication + teamwork + leadership + problemSolving) / 4) * 100) / 100;
}

// ─── Student Success Index (SSI) ─────────────────────────────────────────────

/**
 * SSI = 70% Academic + 20% Skills + 10% Activities
 * Academic score: CGPA / 10 * 100
 * Skills score: overallSkillScore / 10 * 100
 * Activity score: capped at 100 (points / maxPoints * 100)
 */
export function calcSSI(cgpa: number, skillScore: number, activityPoints: number): number {
  const academic = (cgpa / 10) * 100;
  const skills = (skillScore / 10) * 100;
  const activity = Math.min(activityPoints, 100);
  const ssi = 0.7 * academic + 0.2 * skills + 0.1 * activity;
  return Math.round(ssi * 100) / 100;
}

// ─── Placement Readiness ─────────────────────────────────────────────────────

export function calcPlacementReadiness(cgpa: number, skillScore: number, activityPoints: number): number {
  const ssi = calcSSI(cgpa, skillScore, activityPoints);
  // Extra weight on CGPA threshold
  const cgpaBonus = cgpa >= 7.5 ? 10 : cgpa >= 6.5 ? 5 : 0;
  return Math.min(100, Math.round(ssi + cgpaBonus));
}
