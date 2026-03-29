"use client";

import { useState, useEffect, useMemo } from "react";
import StatCard from "@/components/StatCard";
import RiskBadge from "@/components/RiskBadge";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Users, TrendingUp, AlertTriangle, BookOpen, BookX } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

const TooltipStyle = {
  contentStyle: { background: "#ffffff", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", border: "1px solid rgba(73,197,182,0.2)", borderRadius: "6px", fontSize: "13px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "#111827" },
  labelStyle: { color: "var(--lime)", fontWeight: 700 },
  cursor: { fill: "rgba(0,0,0,0.04)" },
};

function heatCell(value: number, max: number) {
  const pct = value / max;
  if (pct >= 0.8) return { bg: "rgba(73,197,182,0.1)", color: "#49c5b6", border: "rgba(73,197,182,0.2)" };
  if (pct >= 0.6) return { bg: "rgba(245,158,11,0.1)", color: "#fbbf24", border: "rgba(245,158,11,0.2)" };
  return { bg: "rgba(239,68,68,0.1)", color: "#f87171", border: "rgba(239,68,68,0.2)" };
}

const selectStyle: React.CSSProperties = {
  fontFamily: "var(--font-secondary, monospace)",
  fontSize: "0.8rem",
  letterSpacing: "0.05em",
  background: "var(--black-card)",
  border: "1px solid var(--border)",
  borderRadius: "4px",
  padding: "5px 10px",
  color: "var(--grey-1)",
  cursor: "pointer",
  outline: "none",
  textTransform: "uppercase",
};

const DEPTS = ["All", "CSE", "IT"];
const YEARS: Record<string, number> = { "1st Year": 1, "2nd Year": 2, "3rd Year": 3, "4th Year": 4 };
const YEAR_SEMS: Record<number, number[]> = { 1: [1, 2], 2: [3, 4], 3: [5, 6], 4: [7, 8] };

export default function FacultyDashboard() {
  const { user: authUser } = useAuth();
  const isStaff = authUser?.role === "staff";

  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedDept, setSelectedDept] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [selectedSem, setSelectedSem] = useState<number | null>(null);

  const authRole    = authUser?.role    ?? null;
  const authClassId = authUser?.classId ?? null;

  useEffect(() => {
    // For staff: only fetch their class's students (server-side filtered)
    // For admin/hod: fetch all students
    const studentsUrl = authRole === "staff" && authClassId
      ? `/api/students?classId=${authClassId}`
      : "/api/students";
    fetch(studentsUrl).then(r => r.json()).then(setAllStudents);
    fetch("/api/classes").then(r => r.json()).then(setClasses);
    fetch("/api/subjects").then(r => r.json()).then(setSubjects);
  }, [authRole, authClassId]);

  // For staff: auto-filter to their assigned class only
  // For admin/hod: apply dropdown filters
  const students = useMemo(() => {
    if (isStaff && authUser?.classId) {
      return allStudents.filter(s => s.class_id === authUser.classId);
    }
    return allStudents.filter(s => {
      if (selectedDept !== "All" && s.dept?.name !== selectedDept) return false;
      if (selectedYear !== "All" && s.year?.id !== YEARS[selectedYear]) return false;
      if (selectedClass !== "All" && s.class?.name !== selectedClass) return false;
      return true;
    });
  }, [allStudents, isStaff, authUser, selectedDept, selectedYear, selectedClass]);

  // Derive staff's assigned class name for display
  const staffClassName = useMemo(() => {
    if (!isStaff || !authUser?.classId) return null;
    return classes.find(c => c.id === authUser.classId)?.name ?? null;
  }, [isStaff, authUser, classes]);

  // Available semesters based on staff's year (from first student's year_id)
  const staffYear = isStaff ? (students[0]?.year?.id ?? null) : null;
  const availableSems = useMemo(() => {
    if (!isStaff || !staffYear) return [];
    return YEAR_SEMS[staffYear] ?? [];
  }, [isStaff, staffYear]);

  // Auto-select first sem when available sems load
  useEffect(() => {
    if (availableSems.length > 0 && selectedSem === null) {
      setSelectedSem(availableSems[0]);
    }
  }, [availableSems, selectedSem]);

  // Get CGPA/attendance for a student for the selected semester
  const getStudentSemData = (s: any, semId: number | null) => {
    const cgpaRec = semId
      ? s.cgpaRecords?.find((r: any) => r.sem_id === semId)
      : s.cgpaRecords?.[0];
    const attnRec = semId
      ? s.attendance?.find((a: any) => a.sem_id === semId)
      : [...(s.attendance ?? [])].sort((a: any, b: any) => b.sem_id - a.sem_id)[0];
    return { sgpa: cgpaRec?.sgpa ?? null, attendance: attnRec?.percentage ?? null };
  };


  const atRisk = students.filter((s) => s.predictions?.[0]?.risk_level && s.predictions[0].risk_level !== "LOW").length;

  const arrearPercent = students.length > 0
    ? Math.round((students.filter((s) => s.marks?.some((m: any) => m.is_arrear === true)).length / students.length) * 100)
    : 0;

  // arrearStudents is derived from the already-filtered `students` (for staff = their class only)
  const arrearStudents = students
    .filter((s) => s.marks?.some((m: any) => m.is_arrear === true))
    .map((s) => ({
      ...s,
      arrearSubjects: s.marks?.filter((m: any) => m.is_arrear === true).map((m: any) => m.subject?.name).filter(Boolean) ?? [],
    }));

  let totalCgpa = 0;
  let cgpaCount = 0;
  students.forEach((s) => {
    const { sgpa } = getStudentSemData(s, isStaff ? selectedSem : null);
    if (sgpa) { totalCgpa += sgpa; cgpaCount++; }
  });
  const classAvgCgpa = cgpaCount > 0 ? (totalCgpa / cgpaCount).toFixed(2) : "0.00";

  // Compute chart data dynamically based on filtered students
  const { heatmapData, classTrend } = useMemo(() => {
    const subjectStats: Record<string, { ia1: number; ia2: number; ia3: number; final: number; count: number }> = {};
    const trendStats: Record<number, { sgpa: number; count: number }> = {};

    students.forEach(s => {
      // Heatmap Data (filtered by selectedSem if present)
      s.marks?.forEach((m: any) => {
        if (selectedSem && m.sem_id !== selectedSem) return;
        const sub = m.subject?.name || "Unknown";
        if (!subjectStats[sub]) subjectStats[sub] = { ia1: 0, ia2: 0, ia3: 0, final: 0, count: 0 };
        subjectStats[sub].ia1 += m.ia1 || 0;
        subjectStats[sub].ia2 += m.ia2 || 0;
        subjectStats[sub].ia3 += m.ia3 || 0;
        subjectStats[sub].final += m.final_exam || 0;
        subjectStats[sub].count++;
      });

      // Class Trend Data (always show trend across semesters)
      s.cgpaRecords?.forEach((r: any) => {
        const sem = r.sem_id;
        if (!sem || !r.sgpa) return;
        if (!trendStats[sem]) trendStats[sem] = { sgpa: 0, count: 0 };
        trendStats[sem].sgpa += r.sgpa;
        trendStats[sem].count++;
      });
    });

    const hmData = Object.keys(subjectStats).map(sub => {
      const c = subjectStats[sub].count || 1;
      return {
        subject: sub,
        ia1: Math.round(subjectStats[sub].ia1 / c),
        ia2: Math.round(subjectStats[sub].ia2 / c),
        ia3: Math.round(subjectStats[sub].ia3 / c),
        final: Math.round(subjectStats[sub].final / c),
      };
    });

    const ctData = Object.keys(trendStats).map(sem => ({
      sem: `Sem ${sem}`,
      avg: parseFloat((trendStats[sem as any].sgpa / trendStats[sem as any].count).toFixed(2))
    })).sort((a, b) => a.sem.localeCompare(b.sem));

    return { heatmapData: hmData, classTrend: ctData };
  }, [students, selectedSem]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", animation: "fadeInUp 0.35s ease both" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//"}</span>
            <h1 style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "1.15rem", fontWeight: 700, color: "var(--white)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Faculty Dashboard</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--grey-3)", letterSpacing: "0.05em" }}>Class-level performance analytics</p>
            {isStaff && staffClassName && (
              <span style={{
                fontFamily: "var(--font-secondary, monospace)", fontSize: "0.72rem", fontWeight: 700,
                background: "rgba(73,197,182,0.12)", color: "var(--lime)", border: "1px solid rgba(73,197,182,0.3)",
                borderRadius: "20px", padding: "2px 10px", letterSpacing: "0.06em",
              }}>
                📚 {staffClassName}
              </span>
            )}
            {/* Semester Selector — shows only sems for the staff's year */}
            {isStaff && availableSems.length > 0 && (
              <div style={{ display: "flex", gap: "2px", background: "var(--black-soft)", border: "1px solid var(--border)", borderRadius: "6px", overflow: "hidden", marginLeft: "8px" }}>
                {availableSems.map(sem => (
                  <button key={sem} onClick={() => setSelectedSem(sem)} style={{
                    fontFamily: "var(--font-secondary, monospace)", fontSize: "0.72rem",
                    fontWeight: 700, letterSpacing: "0.06em", padding: "3px 12px",
                    border: "none", cursor: "pointer", textTransform: "uppercase",
                    background: selectedSem === sem ? "var(--lime)" : "transparent",
                    color: selectedSem === sem ? "#000" : "var(--grey-3)",
                    transition: "all 0.15s",
                  }}>
                    Sem {sem}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Filters — hidden for staff (they only see their class) */}
        {!isStaff && (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <select aria-label="Dept" title="Dept" value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} style={selectStyle}>
              {DEPTS.map((d) => <option key={d} value={d} style={{ background: "#ffffff" }}>{d === "All" ? "All Depts" : d}</option>)}
            </select>
            <select aria-label="Year" title="Year" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} style={selectStyle}>
              <option value="All" style={{ background: "#ffffff" }}>All Years</option>
              {Object.keys(YEARS).map((y) => <option key={y} value={y} style={{ background: "#ffffff" }}>{y}</option>)}
            </select>
            <select aria-label="Class" title="Class" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} style={selectStyle}>
              <option value="All" style={{ background: "#ffffff" }}>All Classes</option>
              {classes.map((c: any) => <option key={c.id} value={c.name} style={{ background: "#ffffff" }}>{c.name}</option>)}
            </select>
            <select aria-label="Subject" title="Subject" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} style={selectStyle}>
              <option value="All" style={{ background: "#ffffff" }}>All Subjects</option>
              {subjects.map((s: any) => <option key={s.id} value={s.name} style={{ background: "#ffffff" }}>{s.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* ── //1 Stats ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//1"}</span>
          <span style={{ fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px" }}>Class Overview</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "1px", background: "var(--border)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden" }}>
          <StatCard title="Class Strength" value={students.length} icon={Users} color="indigo" />
          <StatCard title="Class Avg CGPA" value={classAvgCgpa} icon={TrendingUp} color="lime" />
          <StatCard title="Needs Support" value={atRisk} icon={AlertTriangle} color="red" />
          <StatCard title="Subjects" value={subjects.length} icon={BookOpen} color="blue" />
          <StatCard title="Arrear %" value={`${arrearPercent}%`} icon={BookX} color="red" />
        </div>
      </div>

      {/* ── //2 Charts ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//2"}</span>
          <span style={{ fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px" }}>IA Comparison & CGPA Trend</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
          <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "20px" }}>
            <h2 style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--grey-1)", marginBottom: "16px" }}>IA Comparison by Subject</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={heatmapData} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="subject" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 30]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...TooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                <Bar dataKey="ia1" name="IA1" fill="#c084fc" radius={[2, 2, 0, 0]} />
                <Bar dataKey="ia2" name="IA2" fill="#2779a7" radius={[2, 2, 0, 0]} />
                <Bar dataKey="ia3" name="IA3" fill="#49c5b6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "20px" }}>
            <h2 style={{ fontSize: "1.03rem", fontWeight: 700, color: "var(--grey-1)", marginBottom: "16px" }}>Class CGPA Trend</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={classTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis domain={[6, 9]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...TooltipStyle} />
                <Line type="monotone" dataKey="avg" stroke="#49c5b6" strokeWidth={2} dot={{ r: 3, fill: "#49c5b6" }} name="Avg CGPA" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── //3 Heatmap ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//3"}</span>
          <span style={{ fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px" }}>Performance Heatmap</span>
        </div>
        <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", padding: "20px", overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
            <thead>
              <tr>
                {["Subject", "IA1 (/30)", "IA2 (/30)", "IA3 (/30)", "Final (/100)"].map((h) => (
                  <th key={h} style={{ textAlign: h === "Subject" ? "left" : "center", padding: "8px 12px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.73rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase", borderBottom: "1px solid var(--border)", fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmapData.map((row) => (
                <tr key={row.subject} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--grey-1)" }}>{row.subject}</td>
                  {[{ v: row.ia1, max: 30 }, { v: row.ia2, max: 30 }, { v: row.ia3, max: 30 }, { v: row.final, max: 100 }].map((cell, i) => {
                    const c = heatCell(cell.v, cell.max);
                    return (
                      <td key={i} style={{ padding: "10px 12px", textAlign: "center" }}>
                        <span style={{ padding: "2px 8px", borderRadius: "4px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem", fontWeight: 700, background: c.bg, color: c.color, border: `1px solid ${c.border}` }}>{cell.v}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── //4 Students ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//4"}</span>
          <span style={{ fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px" }}>Class Students</span>
        </div>
        <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
            <thead>
              <tr style={{ background: "var(--black-soft)", borderBottom: "1px solid var(--border)" }}>
                {["Name", "Register No.", isStaff ? `CGPA (Sem ${selectedSem ?? ""})` : "CGPA", ...(isStaff ? ["Attendance"] : []), "Prediction", "Risk", "Action"].map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.73rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const semData = getStudentSemData(s, isStaff ? selectedSem : null);
                return (
                <tr key={s.id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(0,0,0,0.02)"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                  <td style={{ padding: "8px 16px", fontWeight: 600, color: "var(--grey-1)" }}>{s.name}</td>
                  <td style={{
                    padding: "8px 16px",
                    color: "var(--grey-3)",
                    fontFamily: "var(--font-primary, sans-serif)",
                    fontVariantNumeric: "tabular-nums",
                    fontFeatureSettings: '"tnum", "lnum"',
                    lineHeight: 1.2,
                  }}>{s.register_no}</td>
                  <td style={{
                    padding: "8px 16px",
                    fontFamily: "var(--font-primary, sans-serif)",
                    color: "var(--white)",
                    fontWeight: 700,
                    fontVariantNumeric: "tabular-nums",
                    fontFeatureSettings: '"tnum", "lnum"',
                    lineHeight: 1.2,
                  }}>
                    {semData.sgpa ?? "N/A"}
                    {isStaff && selectedSem && <span style={{ fontSize: "0.68rem", color: "var(--grey-3)", marginLeft: "4px" }}>Sem {selectedSem}</span>}
                  </td>
                  {isStaff && (
                    <td style={{ padding: "8px 16px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem" }}>
                      {semData.attendance != null
                        ? <span style={{ color: semData.attendance >= 75 ? "#22c55e" : "#f87171", fontWeight: 700 }}>{semData.attendance.toFixed(1)}%</span>
                        : <span style={{ color: "var(--grey-3)" }}>—</span>}
                    </td>
                  )}
                  <td style={{ padding: "8px 16px", fontFamily: "var(--font-secondary, monospace)", color: "var(--grey-1)" }}>{s.predictions?.[0]?.predicted_final_marks ? "Done" : "Pending"}</td>
                  <td style={{ padding: "8px 16px" }}><RiskBadge level={s.predictions?.[0]?.risk_level ?? "LOW"} /></td>
                  <td style={{ padding: "8px 16px" }}>
                    <Link href={`/students/${s.id}`} style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", fontWeight: 700, color: "var(--lime)", textDecoration: "none" }}>View →</Link>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── //5 Arrear Students ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//5"}</span>
          <span style={{ fontSize: "0.87rem", fontWeight: 600, color: "var(--grey-1)", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px dashed var(--border-mid)", flex: 1, paddingBottom: "2px" }}>
            Arrear Students
            {(selectedDept !== "All" || selectedYear !== "All") && (
              <span style={{ fontWeight: 400, color: "var(--grey-3)", fontSize: "0.77rem", marginLeft: "8px", textTransform: "none" }}>
                — {selectedDept !== "All" ? selectedDept : "All Depts"}{selectedYear !== "All" ? `, ${selectedYear}` : ""}
              </span>
            )}
          </span>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--grey-3)" }}>
            {arrearStudents.length} student{arrearStudents.length !== 1 ? "s" : ""}
          </span>
        </div>
        <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", overflow: "hidden" }}>
          {arrearStudents.length === 0 ? (
            <div style={{ padding: "32px", textAlign: "center", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem" }}>
              No arrear students found for the selected filters.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
              <thead>
                <tr style={{ background: "var(--black-soft)", borderBottom: "1px solid var(--border)" }}>
                  {["#", "Name", "Register No.", "Dept", "Year", "Arrear Subjects", "Count"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.73rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 400 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arrearStudents.map((s, i) => (
                  <tr key={s.id} style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(239,68,68,0.03)"}
                    onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", color: "var(--grey-3)" }}>{i + 1}</td>
                    <td style={{ padding: "10px 14px", fontWeight: 700, color: "var(--grey-1)" }}>{s.name}</td>
                    <td style={{
                      padding: "10px 14px",
                      fontFamily: "var(--font-primary, sans-serif)",
                      fontSize: "0.83rem",
                      color: "var(--grey-3)",
                      fontVariantNumeric: "tabular-nums",
                      fontFeatureSettings: '"tnum", "lnum"',
                      lineHeight: 1.2,
                    }}>{s.register_no}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ background: "rgba(73,197,182,0.1)", color: "#49c5b6", border: "1px solid rgba(73,197,182,0.25)", borderRadius: "5px", padding: "2px 8px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", fontWeight: 700 }}>
                        {s.dept?.name ?? "-"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.83rem", color: "var(--grey-2)" }}>
                      {s.year?.id ? `Year ${s.year.id}` : "-"}
                    </td>
                    <td style={{ padding: "10px 14px", maxWidth: "340px" }}>
                      {s.arrearSubjects.length > 0
                        ? s.arrearSubjects.map((sub: string, idx: number) => (
                          <span key={idx} style={{ display: "inline-block", marginRight: "6px", marginBottom: "3px", background: "rgba(239,68,68,0.08)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "4px", padding: "1px 7px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", fontWeight: 600 }}>{sub}</span>
                        ))
                        : <span style={{ color: "var(--grey-3)" }}>-</span>}
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ background: "rgba(239,68,68,0.12)", color: "#f87171", border: "1px solid rgba(239,68,68,0.25)", borderRadius: "5px", padding: "2px 10px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.82rem", fontWeight: 700 }}>
                        {s.arrearSubjects.length}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
