import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const deptId = searchParams.get("deptId");
  const semId = searchParams.get("semId");

  let query = sb()
    .from("subjects")
    .select("*, dept:departments(*), semester:semesters(*)")
    .order("name");

  if (deptId) query = query.eq("dept_id", parseInt(deptId));
  if (semId) query = query.eq("sem_id", parseInt(semId));

  const { data, error } = await query;
  raise(error, "GET /subjects");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("subjects")
    .insert({
      name: body.name,
      dept_id: body.deptId,
      sem_id: body.semId,
      credits: body.credits ?? 3,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const { error } = await sb().from("subjects").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
