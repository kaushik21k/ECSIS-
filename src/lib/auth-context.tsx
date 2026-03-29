"use client";

import { createContext, useContext, useEffect, useState, useRef, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase";
import type { User, Session } from "@supabase/supabase-js";

export type UserRole = "admin" | "hod" | "staff";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  deptId: number | null;
  classId: number | null;
  deptName?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  profileError: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  profileError: null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]           = useState<AuthUser | null>(null);
  const [loading, setLoading]     = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const router   = useRouter();
  const pathname = usePathname();
  // Use singleton — same cookie-based client everywhere
  const sb = createBrowserSupabase();
  // Prevent double-load from INITIAL_SESSION + SIGNED_IN firing together
  const loadingRef = useRef(false);

  async function loadProfile(authUser: User) {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setProfileError(null);

    try {
      const { data: profile, error } = await sb
        .from("user_profiles")
        .select("*, dept:departments(id,name)")
        .eq("id", authUser.id)
        .single();

      if (error || !profile) {
        // Profile row missing — user is authenticated but no role assigned.
        // Don't sign out (that causes redirect loops). Show a clear error.
        setProfileError(
          "Your account exists but has no role assigned. Ask your administrator to set up your profile."
        );
        setUser(null);
      } else {
        setUser({
          id: authUser.id,
          email: authUser.email ?? "",
          name: profile.name,
          role: profile.role as UserRole,
          deptId: profile.dept_id ?? null,
          classId: profile.class_id ?? null,
          deptName: profile.dept?.name,
        });
      }
    } catch {
      setProfileError("Failed to load profile. Check your connection.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    const handler = async (_event: any, session: any) => {
      const s = session as Session | null;
      if (s?.user) {
        await loadProfile(s.user as User);
      } else {
        setUser(null);
        setProfileError(null);
        setLoading(false);
        if (pathname !== "/login") router.replace("/login");
      }
    };
    const { data: { subscription } } = sb.auth.onAuthStateChange(handler);

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signOut() {
    await sb.auth.signOut();
    setUser(null);
    setProfileError(null);
    router.replace("/login");
  }

  return (
    <AuthContext.Provider value={{ user, loading, profileError, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
