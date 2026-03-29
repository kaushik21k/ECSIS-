import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";
import { calcSoftSkillScore } from "@/lib/calculations";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId");

  let query = sb()
    .from("soft_skills")
    .select("*, student:students(id, name), semester:semesters(id, name)")
    .order("sem_id");

  if (studentId) query = query.eq("student_id", parseInt(studentId));

  const { data, error } = await query;
  raise(error, "GET /skills");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const entries = Array.isArray(body) ? body : [body];

  const rows = entries.map((entry) => ({
    student_id: entry.studentId,
    sem_id: entry.semId ?? 1,
    communication: entry.communication,
    teamwork: entry.teamwork,
    leadership: entry.leadership,
    problem_solving: entry.problemSolving,
    overall_score: calcSoftSkillScore(
      entry.communication, entry.teamwork,
      entry.leadership, entry.problemSolving
    ),
  }));

  const { data, error } = await sb()
    .from("soft_skills")
    .upsert(rows, { onConflict: "student_id,sem_id" })
    .select();
  raise(error, "POST /skills");
  return NextResponse.json(data, { status: 201 });
}
