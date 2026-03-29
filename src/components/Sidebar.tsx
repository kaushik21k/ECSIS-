"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, BookOpen, ClipboardList, Activity,
  Brain, GraduationCap, Settings, CalendarCheck, LogOut, UserCog, UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

type NavItem = { label: string; href: string; icon: React.ElementType; roles: string[] };

const navItems: NavItem[] = [
  { label: "Admin Dashboard", href: "/admin",       icon: LayoutDashboard, roles: ["admin"] },
  { label: "Faculty View",   href: "/faculty",     icon: BookOpen,        roles: ["hod", "staff"] },
  { label: "Students",       href: "/students",    icon: Users,           roles: ["admin", "hod", "staff"] },
  { label: "Attendance",     href: "/attendance",  icon: CalendarCheck,   roles: ["admin", "hod", "staff"] },
  { label: "Marks Entry",    href: "/marks",       icon: ClipboardList,   roles: ["admin", "hod", "staff"] },
  { label: "Activities",     href: "/activities",  icon: Activity,        roles: ["admin", "hod"] },
  { label: "Predictions",    href: "/predictions", icon: Brain,           roles: ["admin", "hod"] },
  { label: "Staff",          href: "/staff",       icon: UserRound,       roles: ["admin"] },
  { label: "Settings",       href: "/settings",    icon: Settings,        roles: ["admin"] },
];

const roleBadge: Record<string, string> = { admin: "Admin", hod: "HoD", staff: "Staff" };

export default function Sidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const role = user?.role ?? "staff";

  const visible = navItems.filter(n => n.roles.includes(role));
  const roleBadgeClass: Record<string, string> = {
    admin: "bg-indigo-500/15 text-indigo-500",
    hod: "bg-amber-500/15 text-amber-500",
    staff: "bg-teal-700/12 text-[var(--lime)]",
  };

  return (
    <aside className="w-[278px] h-full shrink-0 relative z-10 px-[14px] pt-[18px] pb-4 flex flex-col">

      <div className="glass-card rounded-[22px] h-full flex flex-col overflow-hidden relative">

        <div className="absolute -top-20 -right-8 w-[170px] h-[170px] rounded-full pointer-events-none animate-[pulseHalo_4.2s_ease-in-out_infinite] bg-[radial-gradient(circle,rgba(15,118,110,0.2),rgba(15,118,110,0))]" />

        {/* Logo */}
        <div className="flex items-center gap-3 px-[18px] py-[22px] border-b border-[var(--border)]">
          <div className="w-[42px] h-[42px] rounded-xl grid place-items-center shrink-0 text-white shadow-[0_8px_20px_rgba(15,118,110,0.24)] bg-[linear-gradient(140deg,var(--lime),var(--accent-blue))]">
            <GraduationCap size={22} color="#fff" strokeWidth={2.3} />
          </div>
          <div>
            <p className="font-[var(--font-secondary)] text-[1.22rem] font-extrabold text-[var(--grey-1)] tracking-[0.03em] leading-[1.1]">ECSIS</p>
            <p className="text-[0.72rem] text-[var(--grey-3)] tracking-[0.06em] font-bold uppercase">Adaptive Intelligence Console</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-[10px] py-[18px] overflow-y-auto">
          <p className="text-[0.72rem] font-bold tracking-[0.12em] text-[var(--grey-3)] px-3 pt-1 pb-[14px] uppercase">Navigation Grid</p>
          <ul className="list-none p-0 m-0 flex flex-col gap-[7px]">
            {visible.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={[
                      "flex items-center gap-[11px] px-[13px] py-[11px] rounded-xl text-[0.94rem] font-bold no-underline",
                      "transition duration-200 border",
                      active
                        ? "translate-x-[3px] text-[var(--grey-1)] border-[rgba(15,118,110,0.35)] bg-[linear-gradient(130deg,rgba(15,118,110,0.14),rgba(249,115,22,0.12))]"
                        : "text-[var(--grey-2)] border-transparent bg-[rgba(255,255,255,0.35)] hover:bg-[rgba(255,255,255,0.62)] hover:translate-x-[2px]",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "w-[30px] h-[30px] rounded-[9px] grid place-items-center shrink-0",
                        active ? "bg-[rgba(15,118,110,0.18)]" : "bg-[rgba(148,163,184,0.16)]",
                      ].join(" ")}
                    >
                      <Icon size={16} className={active ? "text-[var(--lime)]" : "text-[var(--grey-3)]"} />
                    </span>
                    <span className="flex-1">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User info + sign out */}
        <div className="p-[14px] border-t border-[var(--border)]">
          {user && (
            <div className="mb-[10px] p-[10px] rounded-xl bg-[rgba(255,255,255,0.46)] border border-[var(--border)]">
              <div className="flex items-center gap-2 mb-[6px]">
                <div className="w-[30px] h-[30px] rounded-full bg-[var(--lime-dim)] flex items-center justify-center">
                  <UserCog size={15} className="text-[var(--lime)]" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-[0.82rem] font-bold text-[var(--grey-1)] whitespace-nowrap overflow-hidden text-ellipsis">{user.name}</p>
                  <p className="text-[0.7rem] text-[var(--grey-3)] whitespace-nowrap overflow-hidden text-ellipsis">{user.email}</p>
                </div>
              </div>
              <span className={`inline-block px-2 py-[3px] rounded-full text-[0.68rem] font-bold tracking-[0.06em] uppercase ${roleBadgeClass[role]}`}>
                {roleBadge[role]}{user.deptName ? ` · ${user.deptName}` : ""}
              </span>
            </div>
          )}
          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 rounded-[10px] border border-[var(--border-mid)] px-3 py-[9px] text-[0.78rem] font-bold tracking-[0.06em] uppercase text-[var(--grey-1)] bg-[linear-gradient(120deg,rgba(15,118,110,0.15),rgba(249,115,22,0.16))] transition duration-200 hover:brightness-105"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
