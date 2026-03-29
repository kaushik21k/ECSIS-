import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const deptId = searchParams.get("deptId");
  const yearId = searchParams.get("yearId");

  let query = sb()
    .from("classes")
    .select("*, dept:departments(*), year:years(*), students(count)")
    .order("name");

  if (deptId) query = query.eq("dept_id", parseInt(deptId));
  if (yearId) query = query.eq("year_id", parseInt(yearId));

  const { data, error } = await query;
  raise(error, "GET /classes");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("classes")
    .insert({ name: body.name, dept_id: body.deptId, year_id: body.yearId })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const { error } = await sb().from("classes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
