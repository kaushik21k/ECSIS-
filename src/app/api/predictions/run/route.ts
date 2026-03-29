import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";
import { generatePredictionAI } from "@/lib/prediction";

type FeatureRowInput = {
  studentId: number;
  semId: number;
  studentName?: string;
  deptName?: string;
  ia1?: number;
  ia2?: number;
  ia3?: number;
  previousSgpa?: number;
  skillScore?: number;
  activityPoints?: number;
};

export async function POST(req: NextRequest) {
  const body = await req.json();

  // ── Path A: caller sends feature rows; server runs AI predictions ──
  if (Array.isArray(body) && body[0]?.ia1 !== undefined && body[0]?.semId !== undefined) {
    const featureRows = body as FeatureRowInput[];
    const aiPredictions = await Promise.all(
      featureRows.map(async (r) => {
        const result = await generatePredictionAI({
          ia1: r.ia1,
          ia2: r.ia2,
          ia3: r.ia3,
          previousSgpa: r.previousSgpa,
          skillScore: r.skillScore,
          activityPoints: r.activityPoints,
        });

        return {
          ...r,
          predictedFinalMarks: result.prediction.predictedFinalMarks,
          predictedSgpa: result.prediction.predictedSgpa,
          predictedCgpaNextSem: result.prediction.predictedCgpaNextSem,
          riskScore: result.prediction.riskScore,
          riskLevel: result.prediction.riskLevel,
          predictionSource: result.source,
        };
      })
    );

    const rows = aiPredictions.map((r) => ({
      student_id: r.studentId,
      sem_id: r.semId,
      predicted_final_marks: r.predictedFinalMarks,
      predicted_sgpa: r.predictedSgpa,
      predicted_cgpa_next_sem: r.predictedCgpaNextSem,
      risk_score: r.riskScore,
      risk_level: r.riskLevel,
      prediction_date: new Date().toISOString(),
    }));

    const { data, error } = await sb()
      .from("predictions")
      .upsert(rows, { onConflict: "student_id,sem_id" })
      .select();
    raise(error, "POST /predictions/run (ai)");

    return NextResponse.json(
      {
        saved: data,
        results: aiPredictions,
      },
      { status: 201 }
    );
  }

  // ── Path B: server fetches marks and runs prediction engine ──
  const { semId, deptId, yearId } = body;

  let studentsQuery = sb()
    .from("students")
    .select(`
      id,
      marks(ia1, ia2, ia3),
      cgpaRecords:cgpa_records(sgpa),
      softSkills:soft_skills(overall_score),
      participations(points)
    `);

  if (deptId) studentsQuery = studentsQuery.eq("dept_id", deptId);
  if (yearId) studentsQuery = studentsQuery.eq("year_id", yearId);

  const { data: students, error: studErr } = await studentsQuery;
  raise(studErr, "predictions/run/students");

  const generated = await Promise.all((students ?? []).map(async (student: {
    id: number;
    marks: { ia1: number; ia2: number; ia3: number }[];
    cgpaRecords: { sgpa: number }[];
    softSkills: { overall_score: number | null }[];
    participations: { points: number }[];
  }) => {
    const marks = student.marks ?? [];
    const ia1 = marks.reduce((s, m) => s + (m.ia1 ?? 0), 0) / (marks.length || 1);
    const ia2 = marks.reduce((s, m) => s + (m.ia2 ?? 0), 0) / (marks.length || 1);
    const ia3 = marks.reduce((s, m) => s + (m.ia3 ?? 0), 0) / (marks.length || 1);
    const prevSgpa = student.cgpaRecords?.[0]?.sgpa;
    const skillScore = student.softSkills?.[0]?.overall_score ?? undefined;
    const activityPoints = (student.participations ?? []).reduce((s, p) => s + p.points, 0);

    const result = await generatePredictionAI({
      ia1,
      ia2,
      ia3,
      previousSgpa: prevSgpa,
      skillScore,
      activityPoints,
    });

    return {
      student_id: student.id,
      sem_id: semId,
      predicted_final_marks: result.prediction.predictedFinalMarks,
      predicted_sgpa: result.prediction.predictedSgpa,
      predicted_cgpa_next_sem: result.prediction.predictedCgpaNextSem,
      risk_score: result.prediction.riskScore,
      risk_level: result.prediction.riskLevel,
      prediction_date: new Date().toISOString(),
      prediction_source: result.source,
    };
  }));

  const rows = generated.map(({ prediction_source, ...rest }) => rest);

  const { data, error } = await sb()
    .from("predictions")
    .upsert(rows, { onConflict: "student_id,sem_id" })
    .select();
  raise(error, "predictions/run/insert");
  return NextResponse.json({ saved: data, results: generated }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId");
  const semId = searchParams.get("semId");

  let query = sb()
    .from("predictions")
    .select("*, student:students(id, name), semester:semesters(id, name)")
    .order("prediction_date", { ascending: false });

  if (studentId) query = query.eq("student_id", parseInt(studentId));
  if (semId) query = query.eq("sem_id", parseInt(semId));

  const { data, error } = await query;
  raise(error, "GET /predictions");
  return NextResponse.json(data);
}
