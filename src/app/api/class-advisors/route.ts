import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await sb()
    .from("class_advisors")
    .select("*, class:classes(id, name, dept:departments(name), year:years(id, name))")
    .order("id");
  raise(error, "GET /class-advisors");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("class_advisors")
    .upsert(
      { class_id: body.classId, advisor_name: body.advisorName, advisor_email: body.advisorEmail ?? null },
      { onConflict: "class_id" }
    )
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { classId } = await req.json();
  const { error } = await sb().from("class_advisors").delete().eq("class_id", classId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
