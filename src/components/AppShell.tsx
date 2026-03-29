"use client";

import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/lib/auth-context";
import { Loader2, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import PageReveal from "@/components/PageReveal";
import { motion } from "framer-motion";

// Pages only admin can access
const ADMIN_ONLY = ["/admin", "/settings", "/staff", "/predictions"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const { loading, profileError, signOut, user } = useAuth();
  const isLogin = pathname === "/login";
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Role-based redirect after auth resolves
  useEffect(() => {
    if (loading || isLogin || !user) return;
    const role = user.role;
    // Staff / HoD land on /faculty — never on /admin
    if ((role === "staff" || role === "hod") && pathname === "/admin") {
      router.replace("/faculty");
      return;
    }
    // Staff can't access admin-only pages — send them to /faculty
    if (role === "staff" && ADMIN_ONLY.some(p => pathname.startsWith(p))) {
      router.replace("/faculty");
    }
  }, [loading, isLogin, user, pathname, router]);

  // Login page — no sidebar, no auth checks
  if (isLogin) return <>{children}</>;

  // Resolving session — show spinner
  if (loading) {
    return (
      <div className="shell-fullscreen-center">
        <div className="glass-card smooth-loader shell-loading-card">
          <div className="shell-loading-row">
            <Loader2 size={18} className="spin-loop" color="var(--lime)" />
            <p className="shell-loading-title">
              Loading Workspace
            </p>
          </div>
          <p className="shell-loading-copy">Preparing dashboards, analytics streams, and role-aware controls.</p>
        </div>
      </div>
    );
  }

  // Authenticated but no profile row — show clear error instead of looping
  if (profileError) {
    return (
      <div className="shell-fullscreen-center">
        <div className="glass-card shell-error-card">
          <ShieldAlert size={40} color="#dc2626" className="shell-error-icon" />
          <p className="shell-error-copy">{profileError}</p>
          <button onClick={signOut} className="shell-error-action">Sign Out</button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell-root">
      <Sidebar />
      <main
        className="shell-main"
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
          const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
          setParallax({ x: dx, y: dy });
        }}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        <div className="glass-card shell-stage">
          <motion.div
            className="shell-parallax-orb"
            animate={{ x: parallax.x, y: parallax.y }}
            transition={{ type: "spring", stiffness: 70, damping: 18, mass: 0.7 }}
          />
          <div className="shell-top-glow" />
          <PageReveal routeKey={pathname}>{children}</PageReveal>
        </div>
      </main>
    </div>
  );
}
