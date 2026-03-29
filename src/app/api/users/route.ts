import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// GET — list all users with profiles (admin only)
export async function GET() {
  const { data, error } = await sb()
    .from("user_profiles")
    .select("*, dept:departments(id,name), class:classes(id,name)")
    .order("created_at");
  raise(error, "GET /users");
  return NextResponse.json(data);
}

// POST — create new user + assign profile (admin only)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, email, password, role, deptId, classId } = body;

  if (!name || !email || !password || !role) {
    return NextResponse.json({ error: "name, email, password and role are required" }, { status: 400 });
  }

  // Create the auth user using the Admin API
  const adminClient = sb();
  const { data: authData, error: authErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 });

  // Insert profile
  const { data: profile, error: profileErr } = await adminClient
    .from("user_profiles")
    .insert({
      id: authData.user.id,
      name,
      role,
      dept_id: deptId ?? null,
      class_id: classId ?? null,
    })
    .select("*, dept:departments(id,name), class:classes(id,name)")
    .single();

  if (profileErr) {
    // Roll back auth user
    await adminClient.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json({ error: profileErr.message }, { status: 400 });
  }

  return NextResponse.json({ ...profile, email }, { status: 201 });
}

// DELETE — remove user
export async function DELETE(req: NextRequest) {
  const { userId } = await req.json();
  const adminClient = sb();

  const { error: profileErr } = await adminClient
    .from("user_profiles")
    .delete()
    .eq("id", userId);
  if (profileErr) return NextResponse.json({ error: profileErr.message }, { status: 400 });

  const { error: authErr } = await adminClient.auth.admin.deleteUser(userId);
  if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
