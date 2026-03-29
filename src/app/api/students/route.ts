import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const deptId  = searchParams.get("deptId");
  const yearId  = searchParams.get("yearId");
  const classId = searchParams.get("classId");

  let query = sb()
    .from("students")
    .select(`
      *,
      dept:departments(*),
      year:years(*),
      class:classes(*),
      cgpaRecords:cgpa_records(sgpa, sem_id),
      softSkills:soft_skills(*),
      participations(*, activity:activities(type)),
      predictions(predicted_final_marks, predicted_sgpa, risk_level, prediction_date),
      attendance(sem_id, total_classes, classes_attended, percentage),
      marks(sem_id, ia1, ia2, ia3, final_exam, is_arrear, subject:subjects(name))
    `)
    .order("name");

  if (deptId)  query = query.eq("dept_id",  parseInt(deptId));
  if (yearId)  query = query.eq("year_id",  parseInt(yearId));
  if (classId) query = query.eq("class_id", parseInt(classId));

  try {
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const isArray = Array.isArray(body);
  const payload = isArray ? body.map((b: any) => ({
    name: b.name, register_no: b.registerNo, dept_id: b.deptId,
    year_id: b.yearId, class_id: b.classId, admission_year: b.admissionYear,
    email: b.email, phone: b.phone ?? null
  })) : {
    name: body.name, register_no: body.registerNo, dept_id: body.deptId,
    year_id: body.yearId, class_id: body.classId, admission_year: body.admissionYear,
    email: body.email, phone: body.phone ?? null
  };

  const query = sb().from("students").upsert(payload, { onConflict: "register_no" }).select();
  const { data, error } = await (isArray ? query : query.single());
  raise(error, "POST /students");
  return NextResponse.json(data, { status: 201 });
}
