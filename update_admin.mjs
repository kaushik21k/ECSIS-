import { config } from "dotenv";
config();
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const NEW_PASSWORD = process.env.NEW_ADMIN_PASSWORD;
const TARGET_EMAIL = process.env.ADMIN_EMAIL?.toLowerCase();

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

if (!NEW_PASSWORD) {
  console.error("Missing NEW_ADMIN_PASSWORD env var.");
  process.exit(1);
}

const sb = createClient(
  SUPABASE_URL,
  SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

// Find target user by email when provided; otherwise fall back to first user
const { data: { users }, error } = await sb.auth.admin.listUsers();
if (error) { console.error(error.message); process.exit(1); }

const admin = TARGET_EMAIL
  ? users.find((u) => u.email?.toLowerCase() === TARGET_EMAIL)
  : users[0];

if (!admin) { console.error("No users found"); process.exit(1); }

console.log("Found user:", admin.id, admin.email);

// Only reset password — keep existing email
const { error: upErr } = await sb.auth.admin.updateUserById(admin.id, {
  password: NEW_PASSWORD,
  email_confirm: true,
});

if (upErr) { console.error("Update failed:", upErr.message); process.exit(1); }

// Insert/update profile with admin role
const { error: profileErr } = await sb.from("user_profiles").upsert(
  { id: admin.id, role: "admin", name: "Admin" },
  { onConflict: "id" }
);
if (profileErr) console.warn("Profile upsert warning:", profileErr.message);

console.log(`\nDone! Login with:`);
console.log(`  Email:    ${admin.email}`);
console.log("  Password: [updated via NEW_ADMIN_PASSWORD env var]");
