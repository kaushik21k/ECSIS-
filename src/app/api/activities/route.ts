import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await sb()
    .from("activities")
    .select("*, participations(*, student:students(id, name))")
    .order("date", { ascending: false });
  raise(error, "GET /activities");
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await sb()
    .from("activities")
    .insert({ name: body.name, type: body.type, organizer: body.organizer, date: body.date })
    .select()
    .single();
  raise(error, "POST /activities");
  return NextResponse.json(data, { status: 201 });
}
