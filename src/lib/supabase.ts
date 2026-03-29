import { createClient, SupabaseClient } from "@supabase/supabase-js";

const URL  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// ── Browser singleton hoisted on globalThis ────────────────────────────────
// Avoids Web Locks AbortError ("Lock broken by steal") from @supabase/ssr's
// createBrowserClient when Next.js Turbopack HMR re-runs this module.
const g = globalThis as unknown as { _sbBrowser: SupabaseClient | undefined };

export function createBrowserSupabase(): SupabaseClient {
  if (!g._sbBrowser) {
    g._sbBrowser = createClient(URL, ANON, {
      auth: {
        persistSession: true,
        storageKey: "sb-ecsis-auth",    // stable key across HMR cycles
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return g._sbBrowser;
}

// ── Server-side client (service role, bypasses RLS) ────────────────────────
export function sb(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ANON;
  return createClient(URL, key, { auth: { persistSession: false } });
}

// ── Shared error helper ────────────────────────────────────────────────────
export function raise(error: { message: string } | null, context = "") {
  if (error) throw new Error(`Supabase${context ? ` [${context}]` : ""}: ${error.message}`);
}
