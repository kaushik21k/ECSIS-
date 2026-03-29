"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
    BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    AreaChart, Area,
} from "recharts";
import {
    CalendarCheck, Users, Search, Filter,
    TrendingUp, TrendingDown, AlertTriangle, ChevronDown,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

// ─── Tooltip Style ──────────────────────────────────────────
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
    cursor: { fill: "rgba(0,0,0,0.04)" },
};

const DEPT_COLORS: Record<string, string> = {
    CSE: "#49c5b6",
    IT: "#f87171",
};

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

function AttendanceBadge({ percentage }: { percentage: number }) {
    const color = percentage >= 85 ? "#22c55e" : percentage >= 75 ? "#49c5b6" : percentage >= 60 ? "#f59e0b" : "#f87171";
    const bg = percentage >= 85 ? "rgba(34,197,94,0.12)" : percentage >= 75 ? "rgba(73,197,182,0.1)" : percentage >= 60 ? "rgba(245,158,11,0.12)" : "rgba(248,113,113,0.12)";
    const label = percentage >= 85 ? "GOOD" : percentage >= 75 ? "OKAY" : percentage >= 60 ? "LOW" : "CRITICAL";

    return (
        <span style={{
            display: "inline-flex", alignItems: "center", gap: "4px",
            padding: "3px 8px", borderRadius: "4px",
            background: bg, border: `1px solid ${color}30`,
            fontFamily: "var(--font-secondary, monospace)",
            fontSize: "0.75rem", fontWeight: 700,
            letterSpacing: "0.06em", color,
        }}>
            {percentage.toFixed(1)}% <span style={{ opacity: 0.7 }}>·</span> {label}
        </span>
    );
}

export default function AttendancePage() {
    const { user: authUser } = useAuth();
    const isStaff     = authUser?.role === "staff";
    const authRole    = authUser?.role    ?? null;
    const authClassId = authUser?.classId ?? null;

    const [students, setStudents] = useState<any[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [deptComparison, setDeptComparison] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [deptFilter, setDeptFilter] = useState("All");
    const [yearFilter, setYearFilter] = useState("All");
    const [attendanceFilter, setAttendanceFilter] = useState("All");
    const [chartView, setChartView] = useState<"year" | "sem">("year");

    useEffect(() => {
        const studentsUrl = authRole === "staff" && authClassId
            ? `/api/students?classId=${authClassId}`
            : "/api/students";

        // Staff: no need for dept_comparison (they see only 1 class)
        if (authRole === "staff") {
            Promise.all([
                fetch(studentsUrl).then(r => r.json()),
                fetch("/api/departments").then(r => r.json()),
            ]).then(([stData, dtData]) => {
                setStudents(stData || []);
                setDepartments(dtData || []);
                setLoading(false);
            }).catch(console.error);
        } else {
            Promise.all([
                fetch(studentsUrl).then(r => r.json()),
                fetch("/api/departments").then(r => r.json()),
                fetch("/api/attendance", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "dept_comparison" }),
                }).then(r => r.json()),
            ]).then(([stData, dtData, compData]) => {
                setStudents(stData || []);
                setDepartments(dtData || []);
                setDeptComparison(compData);
                setLoading(false);
            }).catch(console.error);
        }
    }, [authRole, authClassId]);

    // Class label for staff badge
    const staffClassName = authUser?.classId
        ? (students[0]?.class?.name ?? `Class ${authUser.classId}`)
        : null;


    // Calculate overall stats
    const stats = useMemo(() => {
        if (!students.length) return { avg: 0, above85: 0, below75: 0, critical: 0 };

        let totalPct = 0, count = 0, above85 = 0, below75 = 0, critical = 0;
        students.forEach(s => {
            if (s.attendance && s.attendance.length > 0) {
                // Get latest semester attendance
                const sorted = [...s.attendance].sort((a: any, b: any) => b.sem_id - a.sem_id);
                const latest = sorted[0];
                if (latest.percentage != null) {
                    totalPct += latest.percentage;
                    count++;
                    if (latest.percentage >= 85) above85++;
                    if (latest.percentage < 75) below75++;
                    if (latest.percentage < 60) critical++;
                }
            }
        });

        return {
            avg: count > 0 ? parseFloat((totalPct / count).toFixed(1)) : 0,
            above85,
            below75,
            critical,
        };
    }, [students]);

    // Filter students
    const filtered = useMemo(() => {
        return students.filter(s => {
            const matchSearch = s.name?.toLowerCase().includes(search.toLowerCase()) ||
                s.register_no?.toLowerCase().includes(search.toLowerCase());
            const matchDept = deptFilter === "All" || s.dept?.name === deptFilter;
            const matchYear = yearFilter === "All" || s.year?.id === parseInt(yearFilter);

            let matchAttendance = true;
            if (attendanceFilter !== "All") {
                const sorted = [...(s.attendance || [])].sort((a: any, b: any) => b.sem_id - a.sem_id);
                const latestPct = sorted[0]?.percentage ?? 0;
                if (attendanceFilter === "GOOD") matchAttendance = latestPct >= 85;
                else if (attendanceFilter === "OKAY") matchAttendance = latestPct >= 75 && latestPct < 85;
                else if (attendanceFilter === "LOW") matchAttendance = latestPct >= 60 && latestPct < 75;
                else if (attendanceFilter === "CRITICAL") matchAttendance = latestPct < 60;
            }

            return matchSearch && matchDept && matchYear && matchAttendance;
        });
    }, [students, search, deptFilter, yearFilter, attendanceFilter]);

    // Per-student: get latest attendance + change from previous semester
    const studentRows = useMemo(() => {
        return filtered.map(s => {
            const attn = [...(s.attendance || [])].sort((a: any, b: any) => b.sem_id - a.sem_id);
            const latest = attn[0];
            const prev = attn[1];
            const change = latest && prev ? parseFloat((latest.percentage - prev.percentage).toFixed(1)) : null;

            return {
                ...s,
                latestAttendance: latest?.percentage ?? null,
                latestSem: latest?.sem_id ?? null,
                prevAttendance: prev?.percentage ?? null,
                prevSem: prev?.sem_id ?? null,
                attendanceChange: change,
                totalClasses: latest?.total_classes ?? 0,
                attended: latest?.classes_attended ?? 0,
            };
        }).sort((a, b) => (a.latestAttendance ?? 0) - (b.latestAttendance ?? 0));
    }, [filtered]);

    // Department overall attendance chart
    const deptOverallData = useMemo(() => {
        if (!deptComparison?.deptAverages) return [];
        return deptComparison.deptAverages.map((d: any) => ({
            dept: d.dept,
            avg: d.avgAttendance,
            fill: DEPT_COLORS[d.dept] || "#999",
        }));
    }, [deptComparison]);

    // Attendance distribution pie
    const distributionData = useMemo(() => {
        let good = 0, okay = 0, low = 0, critical = 0;
        students.forEach(s => {
            const sorted = [...(s.attendance || [])].sort((a: any, b: any) => b.sem_id - a.sem_id);
            const pct = sorted[0]?.percentage ?? 0;
            if (pct >= 85) good++;
            else if (pct >= 75) okay++;
            else if (pct >= 60) low++;
            else critical++;
        });
        return [
            { name: "≥85% (Good)", value: good, fill: "#22c55e" },
            { name: "75-84% (Okay)", value: okay, fill: "#49c5b6" },
            { name: "60-74% (Low)", value: low, fill: "#f59e0b" },
            { name: "<60% (Critical)", value: critical, fill: "#f87171" },
        ];
    }, [students]);

    const selectStyle: React.CSSProperties = {
        fontFamily: "var(--font-secondary, monospace)",
        fontSize: "0.8rem", letterSpacing: "0.05em",
        background: "var(--black-card)", border: "1px solid var(--border)",
        borderRadius: "4px", padding: "6px 10px", color: "var(--grey-1)",
        cursor: "pointer", outline: "none", textTransform: "uppercase",
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", animation: "fadeInUp 0.35s ease both" }}>

            {/* ── Hero Block ── */}
            <div style={{
                background: "var(--black-card)", border: "1px solid var(--border)",
                borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "24px 28px", position: "relative",
                overflow: "hidden", display: "flex", alignItems: "flex-end",
                justifyContent: "space-between", minHeight: "100px",
            }}>
                <div style={{
                    position: "absolute", inset: 0,
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "6rem", fontWeight: 700,
                    color: "rgba(0,0,0,0.015)",
                    display: "flex", alignItems: "center", paddingLeft: "12px",
                    letterSpacing: "0.1em", pointerEvents: "none",
                    overflow: "hidden", whiteSpace: "nowrap", userSelect: "none",
                }}>ATTENDANCE</div>

                <div style={{ position: "relative", zIndex: 1 }}>
                    <span style={{
                        display: "inline-block",
                        fontFamily: "var(--font-secondary, monospace)",
                        fontSize: "0.73rem", color: "#000", background: "var(--lime)",
                        padding: "2px 8px", borderRadius: "20px",
                        letterSpacing: "0.08em", textTransform: "uppercase",
                        fontWeight: 700, marginBottom: "8px",
                    }}>Student Attendance Tracker</span>
                    <h1 style={{
                        fontSize: "1.8rem", fontWeight: 700, color: "var(--white)",
                        lineHeight: 1.15, letterSpacing: "-0.03em",
                    }}>
                        Attendance Analytics<br />
                        <span style={{ color: "var(--lime)" }}>Department & Student Comparison</span>
                    </h1>
                </div>

                <div style={{ position: "relative", zIndex: 1, textAlign: "right" }}>
                    <div style={{
                        fontFamily: "var(--font-secondary, monospace)",
                        fontSize: "0.73rem", color: "var(--grey-3)",
                        letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1.6,
                    }}>
                        Track · Analyze<br />
                        <strong style={{ color: "var(--lime)", fontSize: "0.78rem" }}>Improve Attendance</strong>
                    </div>
                </div>
            </div>

            {/* ── //1 KPI Cards ── */}
            <div>
                <SectionLabel num="//1" title={isStaff ? `Attendance — ${staffClassName ?? "Your Class"}` : "Attendance Overview"} />
                <div style={{
                    display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1px",
                    background: "var(--border)", border: "1px solid var(--border)",
                    borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden",
                }}>
                    {[
                        { title: "Average Attendance", value: loading ? "..." : `${stats.avg}%`, icon: CalendarCheck, color: "#49c5b6", sub: isStaff ? `${staffClassName ?? "Your class"} students` : "Across all students" },
                        { title: "Good (≥85%)", value: loading ? "..." : stats.above85, icon: TrendingUp, color: "#22c55e", sub: "On track students" },
                        { title: "Below 75%", value: loading ? "..." : stats.below75, icon: TrendingDown, color: "#f59e0b", sub: "Need attention" },
                        { title: "Critical (<60%)", value: loading ? "..." : stats.critical, icon: AlertTriangle, color: "#f87171", sub: "Immediate action" },
                    ].map((kpi, i) => (
                        <div key={i} style={{
                            background: "var(--black-card)", padding: "20px",
                            position: "relative", overflow: "hidden",
                        }}>
                            <div style={{ position: "absolute", top: "10px", right: "12px", opacity: 0.06 }}>
                                <kpi.icon size={48} />
                            </div>
                            <div style={{
                                fontFamily: "var(--font-secondary, monospace)",
                                fontSize: "0.7rem", color: "var(--grey-3)",
                                letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "8px",
                            }}>{String(i + 1).padStart(2, "0")}</div>
                            <div style={{
                                fontSize: "1.9rem", fontWeight: 700, color: kpi.color,
                                fontFamily: "var(--font-secondary, monospace)",
                                lineHeight: 1.1, marginBottom: "4px",
                            }}>{kpi.value}</div>
                            <div style={{
                                fontSize: "0.9rem", fontWeight: 600, color: "var(--grey-1)",
                                marginBottom: "2px",
                            }}>{kpi.title}</div>
                            <div style={{
                                fontFamily: "var(--font-secondary, monospace)",
                                fontSize: "0.73rem", color: "var(--grey-3)", letterSpacing: "0.04em",
                            }}>{kpi.sub}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* //2 Department Comparison — admin/hod only, not staff */}
            {!isStaff && (
            <div>
                <SectionLabel num="//2" title="Department Attendance Comparison" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    {/* Attendance Trend by Dept */}
                    <Card>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                            <CardTitle>Attendance Trend by Department</CardTitle>
                            {/* Year / Sem toggle */}
                            <div style={{ display: "flex", background: "var(--black-soft)", border: "1px solid var(--border)", borderRadius: "6px", overflow: "hidden" }}>
                                {(["year", "sem"] as const).map(v => (
                                    <button key={v} onClick={() => setChartView(v)} style={{
                                        fontFamily: "var(--font-secondary, monospace)", fontSize: "0.72rem",
                                        fontWeight: 700, letterSpacing: "0.06em", padding: "4px 12px",
                                        border: "none", cursor: "pointer", textTransform: "uppercase",
                                        background: chartView === v ? "var(--lime)" : "transparent",
                                        color: chartView === v ? "#000" : "var(--grey-3)",
                                        transition: "all 0.15s",
                                    }}>
                                        {v === "year" ? "Year" : "Semester"}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {/* Year info legend */}
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
                            {[{y:1,s:"Sem 1-2"},{y:2,s:"Sem 3-4"},{y:3,s:"Sem 5-6"},{y:4,s:"Sem 7-8"}].map(({y,s}) => (
                                <span key={y} style={{
                                    fontFamily: "var(--font-secondary, monospace)", fontSize: "0.68rem",
                                    color: "var(--grey-3)", background: "var(--black-soft)",
                                    border: "1px solid var(--border)", borderRadius: "4px", padding: "2px 8px",
                                }}>Y{y} = {s}</span>
                            ))}
                        </div>
                        <ResponsiveContainer width="100%" height={220}>
                            <AreaChart data={chartView === "year" ? (deptComparison?.yearChartData || []) : (deptComparison?.chartData || [])}>
                                <defs>
                                    {Object.entries(DEPT_COLORS).map(([dept, color]) => (
                                        <linearGradient key={dept} id={`grad-${dept}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                                            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                                        </linearGradient>
                                    ))}
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                                <XAxis dataKey="sem" tick={{ fontSize: 13, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis domain={[50, 100]} tick={{ fontSize: 13, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <Tooltip {...TooltipStyle} />
                                <Legend wrapperStyle={{ fontSize: "13px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                                {Object.entries(DEPT_COLORS).map(([dept, color]) => (
                                    <Area key={dept} type="monotone" dataKey={dept} stroke={color} strokeWidth={2}
                                        fill={`url(#grad-${dept})`} dot={{ r: 3, fill: color }} />
                                ))}
                            </AreaChart>
                        </ResponsiveContainer>
                    </Card>

                    {/* Dept-wise Avg Attendance Bar */}
                    <Card>
                        <CardTitle>Overall Average Attendance by Department</CardTitle>
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={deptOverallData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                                <XAxis dataKey="dept" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis domain={[50, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <Tooltip {...TooltipStyle} />
                                <Bar dataKey="avg" name="Avg %" radius={[4, 4, 0, 0]}>
                                    {deptOverallData.map((entry: any, i: number) => (
                                        <Cell key={i} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </Card>
                </div>
            </div>
            )} {/* end !isStaff dept comparison */}

            {/* ── //3 Distribution Pie + Low Attendance Alert ── */}
            <div>
                <SectionLabel num="//3" title="Attendance Distribution & Alerts" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <Card>
                        <CardTitle>Attendance Distribution</CardTitle>
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie
                                    data={distributionData}
                                    cx="50%" cy="50%"
                                    outerRadius={85} innerRadius={50}
                                    dataKey="value"
                                    label={({ name, value }) => `${name}: ${value}`}
                                    labelLine={{ stroke: "rgba(0,0,0,0.15)" }}
                                    style={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, fill: "var(--grey-1)" }}>
                                    {distributionData.map((entry, i) => (
                                        <Cell key={i} fill={entry.fill} stroke="rgba(0,0,0,0.5)" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <Tooltip {...TooltipStyle} />
                            </PieChart>
                        </ResponsiveContainer>
                    </Card>

                    {/* Critical students alert */}
                    <Card>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                            <AlertTriangle size={16} style={{ color: "#f87171" }} />
                            <h2 style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--grey-1)" }}>
                                Critical Attendance Students
                            </h2>
                        </div>
                        <div style={{ maxHeight: "190px", overflowY: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.93rem" }}>
                                <thead>
                                    <tr>
                                        {["Student", "Dept", "Attendance", "Change"].map(h => (
                                            <th key={h} style={{
                                                textAlign: "left", padding: "6px 8px",
                                                fontFamily: "var(--font-secondary, monospace)",
                                                fontSize: "0.7rem", color: "var(--grey-3)",
                                                letterSpacing: "0.08em", textTransform: "uppercase",
                                                borderBottom: "1px solid var(--border)", fontWeight: 400,
                                                position: "sticky", top: 0, background: "var(--black-card)",
                                            }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {studentRows
                                        .filter(s => (s.latestAttendance ?? 100) < 65)
                                        .slice(0, 10)
                                        .map(s => (
                                            <tr key={s.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                                <td style={{ padding: "7px 8px", fontWeight: 600, color: "var(--grey-1)" }}>
                                                    <Link href={`/students/${s.id}`} style={{ color: "var(--grey-1)", textDecoration: "none" }}>
                                                        {s.name}
                                                    </Link>
                                                </td>
                                                <td style={{ padding: "7px 8px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", color: "var(--grey-3)" }}>
                                                    {s.dept?.name}
                                                </td>
                                                <td style={{ padding: "7px 8px" }}>
                                                    <AttendanceBadge percentage={s.latestAttendance ?? 0} />
                                                </td>
                                                <td style={{ padding: "7px 8px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem" }}>
                                                    {s.attendanceChange != null ? (
                                                        <span style={{ color: s.attendanceChange >= 0 ? "#22c55e" : "#f87171" }}>
                                                            {s.attendanceChange >= 0 ? "+" : ""}{s.attendanceChange}%
                                                        </span>
                                                    ) : <span style={{ color: "var(--grey-3)" }}>—</span>}
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            </div>

            {/* ── //4 Student-wise Attendance Table ── */}
            <div>
                <SectionLabel num="//4" title="Student-wise Attendance" />

                {/* Filters */}
                <div style={{
                    background: "var(--black-card)", border: "1px solid var(--border)",
                    borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "14px 16px",
                    display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center",
                    marginBottom: "12px",
                }}>
                    <div style={{ position: "relative", flex: "1", minWidth: "200px" }}>
                        <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--grey-3)" }} />
                        <input
                            type="text" placeholder="Search name or register no..."
                            value={search} onChange={e => setSearch(e.target.value)}
                            style={{
                                width: "100%", paddingLeft: "32px", paddingRight: "12px", paddingTop: "7px", paddingBottom: "7px",
                                fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem",
                                background: "var(--black)", border: "1px solid var(--border)",
                                borderRadius: "4px", color: "var(--grey-1)", outline: "none", letterSpacing: "0.04em",
                            }}
                        />
                    </div>
                    <Filter size={12} style={{ color: "var(--grey-3)" }} />
                    {/* Dept/Year hidden for staff — they only see their class */}
                    {!isStaff && ([
                        { label: "Dept", opts: ["All", "CSE", "IT"], val: deptFilter, set: setDeptFilter },
                        { label: "Year", opts: ["All", "1", "2", "3", "4"], val: yearFilter, set: setYearFilter },
                    ].map(({ label, opts, val, set }) => (
                        <select key={label} aria-label={label} title={label}
                            value={val} onChange={e => set(e.target.value)} style={selectStyle}>
                            {opts.map(o => <option key={o} value={o} style={{ background: "#ffffff" }}>{label}: {o}</option>)}
                        </select>
                    )))}
                    <select aria-label="Attn" title="Attn" value={attendanceFilter}
                        onChange={e => setAttendanceFilter(e.target.value)} style={selectStyle}>
                        {["All", "GOOD", "OKAY", "LOW", "CRITICAL"].map(o => (
                            <option key={o} value={o} style={{ background: "#ffffff" }}>Attn: {o}</option>
                        ))}
                    </select>
                </div>

                {/* Table */}
                <div style={{
                    background: "var(--black-card)", border: "1px solid var(--border)",
                    borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden",
                }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
                        <thead>
                            <tr style={{ borderBottom: "1px solid var(--border)" }}>
                                {["#", "Name", "Register No.", "Dept", "Year", "Latest Sem", "Classes", "Attendance", "vs Prev Sem", ""].map(h => (
                                    <th key={h} style={{
                                        textAlign: "left", padding: "10px 14px",
                                        fontFamily: "var(--font-secondary, monospace)",
                                        fontSize: "0.73rem", color: "var(--grey-3)",
                                        letterSpacing: "0.08em", textTransform: "uppercase",
                                        fontWeight: 400, background: "var(--black-soft)", whiteSpace: "nowrap",
                                    }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {studentRows.map((s, i) => (
                                <tr key={s.id}
                                    style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s", cursor: "default" }}
                                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(0,0,0,0.02)"}
                                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                                    <td style={{ padding: "11px 14px", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem" }}>{i + 1}</td>
                                    <td style={{ padding: "11px 14px", fontWeight: 600, color: "var(--grey-1)" }}>{s.name}</td>
                                    <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", color: "var(--grey-3)" }}>{s.register_no}</td>
                                    <td style={{ padding: "11px 14px" }}>
                                        <span style={{
                                            background: "rgba(73,197,182,0.08)", color: "var(--lime)",
                                            border: "1px solid rgba(73,197,182,0.2)",
                                            fontFamily: "var(--font-secondary, monospace)",
                                            fontSize: "0.75rem", fontWeight: 700, padding: "2px 7px",
                                            borderRadius: "4px", letterSpacing: "0.06em",
                                        }}>{s.dept?.name ?? "-"}</span>
                                    </td>
                                    <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.83rem", color: "var(--grey-1)" }}>Y{s.year?.id}</td>
                                    <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", color: "var(--grey-1)" }}>
                                        {s.latestSem ? `Sem ${s.latestSem}` : "—"}
                                    </td>
                                    <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", color: "var(--grey-1)" }}>
                                        {s.attended}/{s.totalClasses}
                                    </td>
                                    <td style={{ padding: "11px 14px" }}>
                                        {s.latestAttendance != null ? <AttendanceBadge percentage={s.latestAttendance} /> : <span style={{ color: "var(--grey-3)" }}>—</span>}
                                    </td>
                                    <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.83rem" }}>
                                        {s.attendanceChange != null ? (
                                            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                                {s.attendanceChange >= 0 ?
                                                    <TrendingUp size={12} style={{ color: "#22c55e" }} /> :
                                                    <TrendingDown size={12} style={{ color: "#f87171" }} />
                                                }
                                                <span style={{
                                                    color: s.attendanceChange >= 0 ? "#22c55e" : "#f87171",
                                                    fontWeight: 700,
                                                }}>
                                                    {s.attendanceChange >= 0 ? "+" : ""}{s.attendanceChange}%
                                                </span>
                                                <span style={{ color: "var(--grey-3)", fontSize: "0.73rem" }}>
                                                    (was {s.prevAttendance?.toFixed(1)}%)
                                                </span>
                                            </div>
                                        ) : <span style={{ color: "var(--grey-3)" }}>—</span>}
                                    </td>
                                    <td style={{ padding: "11px 14px" }}>
                                        <Link href={`/students/${s.id}`} style={{
                                            fontFamily: "var(--font-secondary, monospace)",
                                            fontSize: "0.77rem", fontWeight: 700,
                                            color: "var(--lime)", textDecoration: "none",
                                            letterSpacing: "0.05em",
                                        }}>View →</Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {filtered.length === 0 && (
                        <div style={{
                            textAlign: "center", padding: "40px",
                            fontFamily: "var(--font-secondary, monospace)",
                            fontSize: "0.85rem", color: "var(--grey-3)", letterSpacing: "0.06em",
                        }}>No students match the filters.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
