"use client";

import { use, useState, useEffect, useMemo } from "react";
import RiskBadge from "@/components/RiskBadge";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import { GraduationCap, Trophy, Target, TrendingUp, TrendingDown, CalendarCheck } from "lucide-react";
import Link from "next/link";

// ─── SPHR Tooltip ──────────────────────────────────────────
const TooltipStyle = {
  contentStyle: {
    background: "#ffffff", boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    border: "1px solid rgba(73,197,182,0.2)",
    borderRadius: "6px",
    fontSize: "13px",
    fontFamily: "var(--font-secondary, monospace)", fontWeight: 600,
    color: "#111827",
  },
  labelStyle: { color: "var(--lime)", fontWeight: 700 },
};

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: "var(--black-card)", border: "1px solid var(--border)",
      borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "20px", position: "relative",
      overflow: "hidden", transition: "border-color 0.22s ease", ...style,
    }}>
      {children}
    </div>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontSize: "1.03rem", fontWeight: 700, color: "var(--grey-1)",
      letterSpacing: "0.02em", marginBottom: "16px",
    }}>{children}</h2>
  );
}

function SectionLabel({ num, title }: { num: string; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
      <span style={{
        fontFamily: "var(--font-secondary, monospace)",
        fontSize: "0.77rem", color: "var(--lime)",
        letterSpacing: "0.08em", fontWeight: 700,
      }}>{num}</span>
      <span style={{
        fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)",
        letterSpacing: "0.06em", textTransform: "uppercase",
        borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px",
      }}>{title}</span>
    </div>
  );
}

function AttendanceBadge({ percentage }: { percentage: number }) {
  const color = percentage >= 85 ? "#22c55e" : percentage >= 75 ? "#49c5b6" : percentage >= 60 ? "#f59e0b" : "#f87171";
  const bg = percentage >= 85 ? "rgba(34,197,94,0.12)" : percentage >= 75 ? "rgba(73,197,182,0.1)" : percentage >= 60 ? "rgba(245,158,11,0.12)" : "rgba(248,113,113,0.12)";
  const label = percentage >= 85 ? "GOOD" : percentage >= 75 ? "OKAY" : percentage >= 60 ? "LOW" : "CRITICAL";

  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      padding: "4px 10px", borderRadius: "4px",
      background: bg, border: `1px solid ${color}30`,
      fontFamily: "var(--font-secondary, monospace)",
      fontSize: "0.8rem", fontWeight: 700,
      letterSpacing: "0.06em", color,
    }}>
      {percentage.toFixed(1)}% · {label}
    </span>
  );
}

export default function StudentProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [s, setS] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/students/${id}`).then(r => r.json()).then(setS);
  }, [id]);

  if (!s) return <div style={{ padding: "40px", textAlign: "center", color: "var(--grey-3)" }}>Loading...</div>;
  if (s.error) return <div style={{ padding: "40px", textAlign: "center", color: "#f87171" }}>Student not found</div>;

  const activities = s.participations?.map((p: any) => ({
    name: p.activity?.name, type: p.activity?.type,
    role: p.role, position: p.position, points: p.points, date: p.activity?.date
  })) || [];

  const softSkills = s.softSkills?.map((sk: any) => [
    { skill: "Communication", A: sk.communication, fullMark: 10 },
    { skill: "Teamwork", A: sk.teamwork, fullMark: 10 },
    { skill: "Leadership", A: sk.leadership, fullMark: 10 },
    { skill: "Problem Solving", A: sk.problem_solving, fullMark: 10 },
  ]).flat() || [];

  const cgpaTrend = s.cgpaRecords?.map((c: any) => ({
    sem: `S${c.sem_id}`, sgpa: c.sgpa, cgpa: c.sgpa
  })).sort((a: any, b: any) => parseInt(a.sem.slice(1)) - parseInt(b.sem.slice(1))) || [];

  const subjectMarks = s.marks?.map((m: any) => ({
    subject: m.subject?.name, ia1: m.ia1, ia2: m.ia2, ia3: m.ia3, final: m.final_exam
  })) || [];

  const cgpa = s.cgpaRecords?.[0]?.sgpa ?? "N/A";
  const riskLevel = s.predictions?.[0]?.risk_level ?? "LOW";

  // ─── Attendance Data ────────────────────────────
  const attendanceRecords = [...(s.attendance || [])].sort((a: any, b: any) => a.sem_id - b.sem_id);
  const latestAttendance = attendanceRecords.length > 0 ? attendanceRecords[attendanceRecords.length - 1] : null;
  const prevAttendance = attendanceRecords.length > 1 ? attendanceRecords[attendanceRecords.length - 2] : null;
  const attendanceChange = latestAttendance && prevAttendance
    ? parseFloat((latestAttendance.percentage - prevAttendance.percentage).toFixed(1))
    : null;

  // Chart data: attendance trend across semesters
  const attendanceTrend = attendanceRecords.map((a: any) => ({
    sem: `Sem ${a.sem_id}`,
    percentage: a.percentage,
    attended: a.classes_attended,
    total: a.total_classes,
  }));

  // Semester-over-semester comparison bar chart
  const semComparison = attendanceRecords.map((a: any, idx: number) => {
    const prev = idx > 0 ? attendanceRecords[idx - 1] : null;
    return {
      sem: `Sem ${a.sem_id}`,
      current: a.percentage,
      previous: prev ? prev.percentage : null,
      change: prev ? parseFloat((a.percentage - prev.percentage).toFixed(1)) : 0,
    };
  });

  const avgAttendance = attendanceRecords.length > 0
    ? parseFloat((attendanceRecords.reduce((sum: number, a: any) => sum + a.percentage, 0) / attendanceRecords.length).toFixed(1))
    : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", animation: "fadeInUp 0.35s ease both" }}>
      {/* Back */}
      <Link href="/students" style={{
        fontFamily: "var(--font-secondary, monospace)",
        fontSize: "0.8rem", color: "var(--lime)",
        textDecoration: "none", letterSpacing: "0.05em",
      }}>← Back to Students</Link>

      {/* ── Profile Header ── */}
      <Card style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
        <div style={{
          width: "56px", height: "56px", borderRadius: "8px",
          background: "var(--lime)", display: "flex",
          alignItems: "center", justifyContent: "center",
          fontSize: "1.55rem", fontWeight: 700, color: "#000",
          fontFamily: "var(--font-secondary, monospace)",
          flexShrink: 0,
        }}>
          {s.name?.[0] ?? "?"}
        </div>
        <div style={{ flex: 1, minWidth: "200px" }}>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--white)", marginBottom: "2px" }}>{s.name}</h1>
          <p style={{
            fontFamily: "var(--font-secondary, monospace)",
            fontSize: "0.77rem", color: "var(--grey-3)", letterSpacing: "0.06em",
          }}>{s.register_no}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "6px", fontSize: "0.9rem", color: "var(--grey-1)" }}>
            <span>📚 {s.dept?.name} · {s.class?.name} · Year {s.year?.id}</span>
            <span>✉️ {s.email || `${s.name?.toLowerCase()?.replace(" ", ".")}@college.edu`}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", textAlign: "center" }}>
          <div>
            <p style={{
              fontSize: "1.9rem", fontWeight: 700, color: "var(--lime)",
              fontFamily: "var(--font-secondary, monospace)",
            }}>{cgpa}</p>
            <p style={{ fontSize: "0.73rem", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", letterSpacing: "0.06em" }}>CURRENT CGPA</p>
          </div>
          <div>
            <p style={{
              fontSize: "1.9rem", fontWeight: 700,
              color: latestAttendance ? (latestAttendance.percentage >= 75 ? "#22c55e" : "#f87171") : "var(--grey-3)",
              fontFamily: "var(--font-secondary, monospace)",
            }}>{latestAttendance ? `${latestAttendance.percentage}%` : "N/A"}</p>
            <p style={{ fontSize: "0.73rem", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", letterSpacing: "0.06em" }}>ATTENDANCE</p>
          </div>
          <div>
            <RiskBadge level={riskLevel} />
            <p style={{ fontSize: "0.73rem", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", letterSpacing: "0.06em", marginTop: "4px" }}>RISK LEVEL</p>
          </div>
        </div>
      </Card>

      {/* ── //1 Quick Stats ── */}
      <div>
        <SectionLabel num="//1" title="Quick Stats" />
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "1px",
          background: "var(--border)", border: "1px solid var(--border)",
          borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden",
        }}>
          {[
            { label: "CGPA", value: cgpa, icon: GraduationCap, color: "var(--lime)" },
            { label: "Predicted SGPA", value: s.predictions?.[0]?.predicted_sgpa ?? "N/A", icon: TrendingUp, color: "#22c55e" },
            { label: "Activity Pts", value: `${activities.reduce((sum: number, a: any) => sum + (a.points || 0), 0)} pts`, icon: Trophy, color: "#f59e0b" },
            { label: "Avg Attendance", value: `${avgAttendance}%`, icon: CalendarCheck, color: avgAttendance >= 75 ? "#49c5b6" : "#f87171" },
            {
              label: "Attn Change",
              value: attendanceChange != null ? `${attendanceChange >= 0 ? "+" : ""}${attendanceChange}%` : "N/A",
              icon: attendanceChange != null && attendanceChange >= 0 ? TrendingUp : TrendingDown,
              color: attendanceChange != null ? (attendanceChange >= 0 ? "#22c55e" : "#f87171") : "var(--grey-3)",
            },
          ].map((stat, i) => (
            <div key={i} style={{
              background: "var(--black-card)", padding: "16px 14px",
              textAlign: "center", position: "relative",
            }}>
              <stat.icon size={16} style={{ color: stat.color, marginBottom: "6px" }} />
              <p style={{
                fontSize: "1.45rem", fontWeight: 700, color: stat.color,
                fontFamily: "var(--font-secondary, monospace)", lineHeight: 1.1,
              }}>{stat.value}</p>
              <p style={{
                fontSize: "0.7rem", color: "var(--grey-3)",
                fontFamily: "var(--font-secondary, monospace)",
                letterSpacing: "0.06em", textTransform: "uppercase", marginTop: "4px",
              }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── //2 Attendance Section ── */}
      <div>
        <SectionLabel num="//2" title="Attendance Analysis" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>

          {/* Attendance Trend */}
          <Card>
            <CardTitle>Attendance Trend Across Semesters</CardTitle>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={attendanceTrend}>
                <defs>
                  <linearGradient id="attendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#49c5b6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#49c5b6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...TooltipStyle} />
                <ReferenceLine y={75} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: "75% Min", position: "right", fontSize: 9, fill: "#f59e0b" }} />
                <Area type="monotone" dataKey="percentage" stroke="#49c5b6" strokeWidth={2.5}
                  fill="url(#attendGrad)" dot={{ r: 4, fill: "#49c5b6", stroke: "#000", strokeWidth: 2 }} name="Attendance %" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          {/* Semester-over-Semester Comparison */}
          <Card>
            <CardTitle>Semester Comparison (Current vs Previous)</CardTitle>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={semComparison} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...TooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                <Bar dataKey="current" name="This Semester" fill="#49c5b6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="previous" name="Previous Semester" fill="rgba(0,0,0,0.15)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Detailed Attendance Table */}
        <Card style={{ marginTop: "16px" }}>
          <CardTitle>Attendance Records by Semester</CardTitle>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
            <thead>
              <tr>
                {["Semester", "Total Classes", "Attended", "Percentage", "Status", "vs Previous"].map(h => (
                  <th key={h} style={{
                    textAlign: "left", padding: "8px 12px",
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "0.73rem", color: "var(--grey-3)",
                    letterSpacing: "0.08em", textTransform: "uppercase",
                    borderBottom: "1px solid var(--border)", fontWeight: 400,
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {attendanceRecords.map((a: any, idx: number) => {
                const prev = idx > 0 ? attendanceRecords[idx - 1] : null;
                const change = prev ? parseFloat((a.percentage - prev.percentage).toFixed(1)) : null;
                return (
                  <tr key={a.sem_id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(0,0,0,0.02)"}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                    <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem" }}>
                      Semester {a.sem_id}
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem", color: "var(--grey-1)" }}>
                      {a.total_classes}
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem", color: "var(--white)", fontWeight: 700 }}>
                      {a.classes_attended}
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <AttendanceBadge percentage={a.percentage} />
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{
                        width: "80px", height: "4px", borderRadius: "4px",
                        background: "var(--grey-4)", overflow: "hidden",
                      }}>
                        <div style={{
                          height: "100%",
                          width: `${Math.min(100, a.percentage)}%`,
                          background: a.percentage >= 85 ? "#22c55e" : a.percentage >= 75 ? "#49c5b6" : a.percentage >= 60 ? "#f59e0b" : "#f87171",
                          borderRadius: "4px",
                          transition: "width 0.5s ease",
                        }} />
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.83rem" }}>
                      {change != null ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          {change >= 0 ?
                            <TrendingUp size={12} style={{ color: "#22c55e" }} /> :
                            <TrendingDown size={12} style={{ color: "#f87171" }} />
                          }
                          <span style={{
                            color: change >= 0 ? "#22c55e" : "#f87171",
                            fontWeight: 700,
                          }}>
                            {change >= 0 ? "+" : ""}{change}%
                          </span>
                        </div>
                      ) : <span style={{ color: "var(--grey-3)", fontSize: "0.75rem" }}>First Sem</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {/* ── //3 Academic Performance ── */}
      <div>
        <SectionLabel num="//3" title="Academic Performance" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          {/* SGPA / CGPA Trend */}
          <Card>
            <CardTitle>SGPA & CGPA Trend</CardTitle>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={cgpaTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis domain={[5, 10]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...TooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                <Line type="monotone" dataKey="sgpa" stroke="#49c5b6" strokeWidth={2} dot={{ r: 4, fill: "#49c5b6" }} name="SGPA" />
                <Line type="monotone" dataKey="cgpa" stroke="#22c55e" strokeWidth={2} strokeDasharray="5 5" dot={false} name="CGPA" />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Soft Skills Radar */}
          <Card>
            <CardTitle>Soft Skills Radar</CardTitle>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={softSkills}>
                <PolarGrid stroke="rgba(0,0,0,0.08)" />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 14, fill: "#777" }} />
                <Radar name="Score" dataKey="A" stroke="#c084fc" fill="#c084fc" fillOpacity={0.25} />
                <Tooltip {...TooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>

      {/* ── //4 Subject Marks ── */}
      <div>
        <SectionLabel num="//4" title="Subject-wise Marks" />
        <Card>
          <CardTitle>IA1 → Final Exam Marks by Subject</CardTitle>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={subjectMarks} barSize={12}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="subject" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
              <Tooltip {...TooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
              <Bar dataKey="ia1" name="IA1" fill="#c084fc" radius={[2, 2, 0, 0]} />
              <Bar dataKey="ia2" name="IA2" fill="#2779a7" radius={[2, 2, 0, 0]} />
              <Bar dataKey="ia3" name="IA3" fill="#49c5b6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="final" name="Final" fill="#22c55e" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* ── //5 Activities ── */}
      <div>
        <SectionLabel num="//5" title="Activity Achievements" />
        <Card>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {activities.length === 0 && (
              <div style={{
                textAlign: "center", padding: "20px",
                fontFamily: "var(--font-secondary, monospace)",
                fontSize: "0.83rem", color: "var(--grey-3)", letterSpacing: "0.05em",
              }}>No activities recorded</div>
            )}
            {activities.map((a: any, i: number) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: "12px",
                padding: "10px 14px", borderRadius: "8px",
                background: "rgba(0,0,0,0.02)",
                border: "1px solid var(--border)",
                transition: "border-color 0.2s",
              }}>
                <div style={{
                  width: "36px", height: "36px", borderRadius: "6px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.15rem",
                  background: a.type === "HACKATHON" ? "rgba(73,197,182,0.12)" :
                    a.type === "WORKSHOP" ? "rgba(34,211,238,0.12)" : "rgba(200,241,0,0.1)",
                }}>
                  {a.type === "HACKATHON" ? "💻" : a.type === "WORKSHOP" ? "📖" : "🏆"}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, color: "var(--grey-1)", fontSize: "0.97rem" }}>{a.name}</p>
                  <p style={{
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "0.73rem", color: "var(--grey-3)", letterSpacing: "0.04em",
                  }}>{a.type} · {a.date}</p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <p style={{
                    fontFamily: "var(--font-secondary, monospace)",
                    fontWeight: 700, color: "var(--lime)", fontSize: "0.9rem",
                  }}>+{a.points} pts</p>
                  <p style={{
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "0.7rem", color: "var(--grey-3)",
                  }}>{a.role}{a.position ? ` · ${a.position}` : ""}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
