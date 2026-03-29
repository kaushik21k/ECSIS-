import { NextRequest, NextResponse } from "next/server";

/**
 * Lightweight middleware — no Supabase session checks here.
 *
 * Why: The browser Supabase client stores sessions in localStorage (not cookies),
 * so server-side session reads always fail and produce "Refresh Token Not Found" spam.
 * Auth redirects are handled client-side by AuthProvider in the app shell.
 */
export function middleware(req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.svg$).*)"],
};
