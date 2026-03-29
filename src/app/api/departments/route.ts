import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await sb()
    .from("departments")
    .select("*, students(count), classes(count)")
    .order("name");
  raise(error, "GET /departments");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("departments")
    .insert({ name: body.name, hod_name: body.hodName })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const { error } = await sb().from("departments").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
