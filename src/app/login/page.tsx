"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase";
import { GraduationCap, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const router = useRouter();
  const sb = createBrowserSupabase();

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error: err, data } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const { data: profile } = await sb.from("user_profiles").select("role").eq("id", data.user.id).single();
    const dest = profile?.role === "admin" ? "/admin" : "/faculty";
    router.replace(dest);
  }

  async function handleGoogle() {
    setLoading(true);
    setError("");
    const { error: err } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/faculty` },
    });
    if (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function onCardMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 8;
    const rotateX = (0.5 - py) * 8;
    setTilt({ x: rotateX, y: rotateY });
  }

  return (
    <div className="min-h-screen grid place-items-center p-[26px] relative [perspective:1200px]">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0, rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        onMouseMove={onCardMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="glass-card w-full max-w-[470px] rounded-[24px] p-[30px] relative overflow-hidden transition-transform duration-150 ease-out [transform-style:preserve-3d]"
      >
        <div className="absolute -top-[110px] -right-[90px] w-[230px] h-[230px] rounded-full pointer-events-none bg-[radial-gradient(circle,rgba(15,118,110,0.22),rgba(15,118,110,0))]" />

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-[11px]">
            <div className="w-[46px] h-[46px] rounded-[13px] bg-[linear-gradient(140deg,var(--lime),var(--accent-blue))] grid place-items-center text-white shadow-[0_12px_28px_rgba(15,118,110,0.28)]">
              <GraduationCap size={24} />
            </div>
            <div>
              <p className="font-[var(--font-secondary)] font-extrabold text-[var(--grey-1)] text-[1.2rem] tracking-[0.03em]">ECSIS</p>
              <p className="text-[var(--grey-3)] text-[0.76rem] tracking-[0.06em] uppercase font-bold">Predictive Campus Grid</p>
            </div>
          </div>
          <div className="inline-flex items-center gap-[6px] rounded-full bg-[rgba(15,118,110,0.12)] text-[var(--lime)] px-[10px] py-[5px] text-[0.72rem] font-bold tracking-[0.06em] uppercase">
            <Sparkles size={13} /> AI Ready
          </div>
        </div>

        <h2 className="mb-[6px] text-[var(--grey-1)] font-[var(--font-secondary)] uppercase tracking-[0.08em] text-[0.87rem]">
          Sign In To Workspace
        </h2>
        <p className="mb-[22px] text-[var(--grey-3)] text-[0.87rem]">
          Secure access for staff, advisors, and admins with live analytics context.
        </p>

        <button
          onClick={handleGoogle}
          disabled={loading}
          className={`w-full flex items-center justify-center gap-[10px] rounded-xl border border-[var(--border-mid)] px-4 py-[11px] text-[0.9rem] font-bold mb-[18px] bg-[rgba(255,255,255,0.9)] text-slate-800 transition ${loading ? "opacity-70" : "opacity-100 hover:bg-white"}`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue With Google
        </button>

        <div className="flex items-center gap-3 mb-[18px]">
          <div className="flex-1 h-px bg-[var(--border)]" />
          <span className="text-[0.71rem] text-[var(--grey-3)] font-[var(--font-secondary)] uppercase tracking-[0.08em]">or</span>
          <div className="flex-1 h-px bg-[var(--border)]" />
        </div>

        <form onSubmit={handleEmail} className="flex flex-col gap-[13px]">
          <label className="text-[0.7rem] text-[var(--grey-3)] font-[var(--font-secondary)] uppercase tracking-[0.09em] font-bold">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@college.edu"
            required
            className="w-full bg-[rgba(255,255,255,0.86)] border border-[var(--border)] rounded-xl px-3 py-[11px] text-[0.9rem] text-[var(--grey-1)] outline-none focus:border-[rgba(15,118,110,0.45)] focus:ring-4 focus:ring-[rgba(15,118,110,0.14)]"
          />

          <label className="text-[0.7rem] text-[var(--grey-3)] font-[var(--font-secondary)] uppercase tracking-[0.09em] font-bold mt-[3px]">
            Password
          </label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
              required
              className="w-full bg-[rgba(255,255,255,0.86)] border border-[var(--border)] rounded-xl pl-3 pr-10 py-[11px] text-[0.9rem] text-[var(--grey-1)] outline-none focus:border-[rgba(15,118,110,0.45)] focus:ring-4 focus:ring-[rgba(15,118,110,0.14)]"
            />
            <button
              type="button"
              onClick={() => setShowPw((p) => !p)}
              className="absolute right-[10px] top-1/2 -translate-y-1/2 bg-transparent border-0 text-[var(--grey-3)] p-0"
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && <p className="text-[0.8rem] text-red-700 bg-[rgba(220,38,38,0.08)] border border-[rgba(220,38,38,0.24)] rounded-[10px] px-[10px] py-2">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className={`mt-1 rounded-xl border-0 px-3 py-3 text-white font-[var(--font-secondary)] text-[0.8rem] font-extrabold tracking-[0.08em] uppercase flex items-center justify-center gap-2 shadow-[0_12px_22px_rgba(15,118,110,0.22)] bg-[linear-gradient(130deg,var(--lime),var(--accent-blue))] transition ${loading ? "opacity-70" : "opacity-100 hover:brightness-105"}`}
          >
            {loading && <Loader2 size={14} className="spin-loop" />}
            {loading ? "Signing In..." : "Enter Dashboard"}
          </button>
        </form>

        <p className="text-[0.73rem] text-[var(--grey-3)] text-center mt-[18px]">
          Need access? Contact your system administrator.
        </p>
      </motion.div>
    </div>
  );
}
