import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("participations")
    .insert({
      student_id: body.studentId,
      activity_id: body.activityId,
      role: body.role,
      position: body.position ?? null,
      points: body.points ?? 0,
    })
    .select()
    .single();
  raise(error, "POST /activities/participate");
  return NextResponse.json(data, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId");

  let query = sb()
    .from("participations")
    .select("*, activity:activities(*), student:students(id, name)");

  if (studentId) query = query.eq("student_id", parseInt(studentId));

  const { data, error } = await query;
  raise(error, "GET /activities/participate");
  return NextResponse.json(data);
}
