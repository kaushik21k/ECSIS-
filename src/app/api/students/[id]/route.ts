import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data, error } = await sb()
    .from("students")
    .select(`
      *,
      dept:departments(*),
      year:years(*),
      class:classes(*),
      marks(*, subject:subjects(*), semester:semesters(*)),
      cgpaRecords:cgpa_records(* , semester:semesters(*)),
      predictions(*, semester:semesters(*)),
      participations(*, activity:activities(*)),
      softSkills:soft_skills(*),
      attendance(*, semester:semesters(*))
    `)
    .eq("id", parseInt(id))
    .single();

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { data, error } = await sb()
    .from("students")
    .update(body)
    .eq("id", parseInt(id))
    .select()
    .single();
  raise(error, "PATCH /students/[id]");
  return NextResponse.json(data);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { error } = await sb().from("students").delete().eq("id", parseInt(id));
  raise(error, "DELETE /students/[id]");
  return NextResponse.json({ success: true });
}
