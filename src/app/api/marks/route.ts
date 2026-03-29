import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";
import { calcInternalTotal, calcOverallTotal, calcGrade } from "@/lib/calculations";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId");
  const semId = searchParams.get("semId");

  let query = sb()
    .from("marks")
    .select("*, subject:subjects(*), student:students(id, name, register_no)");

  if (studentId) query = query.eq("student_id", parseInt(studentId));
  if (semId) query = query.eq("sem_id", parseInt(semId));

  const { data, error } = await query;
  raise(error, "GET /marks");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const entries = Array.isArray(body) ? body : [body];

  const rows = entries.map((entry: any) => {
    const ia1 = entry.ia1 ?? 0;
    const ia2 = entry.ia2 ?? 0;
    const ia3 = entry.ia3 ?? 0;
    const finalExam = entry.finalExam ?? 0;
    const attendance = entry.attendance ?? 0;
    const isArrear = entry.isArrear ?? false;
    const internalTotal = calcInternalTotal(ia1, ia2, ia3);
    const overallTotal = calcOverallTotal(internalTotal, finalExam);
    const grade = calcGrade(overallTotal);
    return {
      student_id: entry.studentId,
      subject_id: entry.subjectId,
      sem_id: entry.semId,
      ia1, ia2, ia3,
      final_exam: finalExam,
      internal_total: internalTotal,
      overall_total: overallTotal,
      grade,
      attendance_percentage: attendance,
      is_arrear: isArrear,
    };
  });

  const { data, error } = await sb()
    .from("marks")
    .upsert(rows, { onConflict: "student_id,subject_id,sem_id" })
    .select();
  raise(error, "POST /marks");
  return NextResponse.json(data, { status: 201 });
}
