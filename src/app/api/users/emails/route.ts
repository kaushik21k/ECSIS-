import { NextResponse } from "next/server";
import { sb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const adminClient = sb();
  // Fetch emails from auth admin API
  const { data: authData, error: authErr } = await adminClient.auth.admin.listUsers();
  
  if (authErr || !authData?.users) {
    return NextResponse.json({});
  }

  const emailMap: Record<string, string> = {};
  authData.users.forEach(u => {
    emailMap[u.id] = u.email || "";
  });

  return NextResponse.json(emailMap);
}
