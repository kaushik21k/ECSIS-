"use client";

import { useState, useEffect, useMemo } from "react";
import StatCard from "@/components/StatCard";
import RiskBadge from "@/components/RiskBadge";
import { SkeletonStatCard, SkeletonCard, SkeletonTable, LoadingSpinner } from "@/components/SkeletonLoader";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area,
} from "recharts";
import {
  Users, TrendingUp, AlertTriangle, CheckCircle,
  Activity, Filter, CalendarCheck, BookX, X as XIcon,
} from "lucide-react";

const TooltipStyle = {
  contentStyle: {
    background: "rgba(255,255,255,0.95)",
    border: "1px solid rgba(15,118,110,0.25)",
    borderRadius: "12px",
    fontSize: "13px",
    fontFamily: "var(--font-secondary, monospace)",
    color: "#0f172a",
    boxShadow: "0 18px 30px -24px rgba(15,23,42,0.7)",
    backdropFilter: "blur(8px)",
  },
  labelStyle: { color: "var(--lime)", fontWeight: 700 },
  cursor: { fill: "rgba(15,118,110,0.06)" },
};

function SectionLabel({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-baseline gap-2 mb-3">
      <span className="font-[var(--font-primary)] text-[0.9rem] text-[var(--lime)] tracking-[0.04em] font-semibold">{num}</span>
      <span className="text-[0.87rem] font-semibold text-[var(--grey-1)] tracking-[0.06em] uppercase border-b border-dashed border-[var(--border-mid)] flex-1 pb-[2px]">
        {title}
      </span>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`glass-card rounded-[14px] p-5 relative overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] ${className}`}>
      {children}
    </div>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[1.03rem] font-bold text-[var(--grey-1)] tracking-[0.02em] mb-4">{children}</h2>;
}

function SPHRSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      aria-label={label}
      title={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="font-[var(--font-secondary)] text-[0.8rem] tracking-[0.05em] bg-[var(--black-card)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-[var(--grey-1)] uppercase outline-none"
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {label}: {o}
        </option>
      ))}
    </select>
  );
}

export default function AdminDashboard() {
  const [dept, setDept] = useState("All");
  const [year, setYear] = useState("All");
  const [sem, setSem] = useState("All");

  const [students, setStudents] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [attendanceComparison, setAttendanceComparison] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [deptOptions, setDeptOptions] = useState(["All"]);
  const [yearOptions] = useState(["All", "1st Year", "2nd Year", "3rd Year", "4th Year"]);

  const yearSemMap: Record<string, string[]> = {
    All: ["All", "Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"],
    "1st Year": ["All", "Sem 1", "Sem 2"],
    "2nd Year": ["All", "Sem 3", "Sem 4"],
    "3rd Year": ["All", "Sem 5", "Sem 6"],
    "4th Year": ["All", "Sem 7", "Sem 8"],
  };
  const semOptions = yearSemMap[year] ?? yearSemMap.All;

  useEffect(() => {
    if (!semOptions.includes(sem)) setSem("All");
  }, [year, semOptions, sem]);

  const DEPT_COLORS = ["#0f766e", "#f97316"];
  const DEPT_COLOR_MAP: Record<string, string> = { CSE: "#0f766e", IT: "#f97316" };

  useEffect(() => {
    Promise.all([
      fetch("/api/students").then((r) => r.json()),
      fetch("/api/departments").then((r) => r.json()),
      fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dept_comparison" }),
      }).then((r) => r.json()),
    ])
      .then(([stData, dtData, attData]) => {
        setStudents(Array.isArray(stData) ? stData : []);
        setDepartments(Array.isArray(dtData) ? dtData : []);
        setAttendanceComparison(attData);
        setDeptOptions(["All", ...(Array.isArray(dtData) ? dtData : []).map((d: any) => d.name)]);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  const yearMap: Record<string, number> = { "1st Year": 1, "2nd Year": 2, "3rd Year": 3, "4th Year": 4 };
  const selectedYearId = year !== "All" ? yearMap[year] ?? null : null;
  const selectedSemId = sem !== "All" ? parseInt(sem.replace("Sem ", ""), 10) : null;

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (dept !== "All" && s.dept?.name !== dept) return false;
      if (selectedYearId !== null && s.year?.id !== selectedYearId) return false;
      return true;
    });
  }, [students, dept, selectedYearId]);

  const totalStudents = filteredStudents.length;

  let totalCgpa = 0;
  let cgpaCount = 0;
  let riskCount = 0;

  filteredStudents.forEach((s) => {
    const sortedCgpa = [...(s.cgpaRecords ?? [])].sort((a: any, b: any) => b.sem_id - a.sem_id);
    const cgpaRec = selectedSemId ? sortedCgpa.find((r: any) => r.sem_id === selectedSemId) ?? sortedCgpa[0] : sortedCgpa[0];
    if (cgpaRec?.sgpa) {
      totalCgpa += cgpaRec.sgpa || 0;
      cgpaCount++;
    }
    const risk = s.predictions?.[0]?.risk_level || "LOW";
    if (risk !== "LOW") riskCount++;
  });

  const avgCgpa = cgpaCount > 0 ? (totalCgpa / cgpaCount).toFixed(2) : "0.00";
  const totalAtRisk = riskCount;
  const passPercent = totalStudents > 0 ? Math.round(((totalStudents - totalAtRisk) / totalStudents) * 100) : 0;

  const avgAttendance = useMemo(() => {
    let total = 0;
    let count = 0;
    filteredStudents.forEach((s) => {
      if (s.attendance && s.attendance.length > 0) {
        const sortedAtt = [...s.attendance].sort((a: any, b: any) => b.sem_id - a.sem_id);
        const attRec = selectedSemId ? sortedAtt.find((a: any) => a.sem_id === selectedSemId) ?? sortedAtt[0] : sortedAtt[0];
        if (attRec?.percentage != null) {
          total += attRec.percentage;
          count++;
        }
      }
    });
    return count > 0 ? (total / count).toFixed(1) : "0.0";
  }, [filteredStudents, selectedSemId]);

  const atRiskStudents = useMemo(() => {
    return filteredStudents.filter((s) => s.predictions?.[0]?.risk_level && s.predictions[0].risk_level !== "LOW");
  }, [filteredStudents]);

  const arrearPercent = useMemo(() => {
    if (totalStudents === 0) return "0";
    const withArrear = filteredStudents.filter((s) => s.marks?.some((m: any) => m.is_arrear === true));
    return Math.round((withArrear.length / totalStudents) * 100);
  }, [filteredStudents, totalStudents]);

  const riskDistribution = useMemo(() => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    filteredStudents.forEach((s) => counts[(s.predictions?.[0]?.risk_level as keyof typeof counts) || "LOW"]++);
    return [
      { name: "Low", value: counts.LOW, fill: "#0f766e" },
      { name: "Medium", value: counts.MEDIUM, fill: "#f59e0b" },
      { name: "High", value: counts.HIGH, fill: "#dc2626" },
    ];
  }, [filteredStudents]);

  const filteredDept = useMemo(() => {
    if (!departments.length) return [];
    return departments.map((d) => {
      const studs = students.filter((s) => s.dept?.name === d.name);
      const pCount = studs.filter((s) => (s.predictions?.[0]?.risk_level || "LOW") === "LOW").length;
      return {
        dept: d.name,
        passPercent: studs.length > 0 ? Math.round((pCount / studs.length) * 100) : 0,
      };
    });
  }, [students, departments]);

  const cgpaTrendData = useMemo(() => {
    if (!students.length) return [];
    const depts = ["CSE", "IT"];
    return [1, 2, 3].map((semId) => {
      const dataPoint: any = { sem: `Sem ${semId}` };
      let semHasData = false;

      depts.forEach((dName) => {
        const studList = students.filter((s) => s.dept?.name === dName);
        let sum = 0;
        let count = 0;
        studList.forEach((s) => {
          const r = s.cgpaRecords?.find((x: any) => x.sem_id === semId);
          if (r && r.sgpa) {
            sum += r.sgpa;
            count++;
          }
        });

        if (count > 0) {
          dataPoint[dName] = parseFloat((sum / count).toFixed(2));
          semHasData = true;
        } else {
          dataPoint[dName] = 0;
        }
      });

      return semHasData ? dataPoint : { sem: `Sem ${semId}`, CSE: 0, IT: 0 };
    });
  }, [students]);

  const skillData = useMemo(() => {
    if (!filteredStudents.length) return [];

    let comm = 0;
    let prob = 0;
    let team = 0;
    let commCount = 0;
    let probCount = 0;
    let teamCount = 0;

    filteredStudents.forEach((s) => {
      if (s.softSkills && s.softSkills.length > 0) {
        const latest = s.softSkills[0];
        if (latest.communication) {
          comm += latest.communication;
          commCount++;
        }
        if (latest.problem_solving) {
          prob += latest.problem_solving;
          probCount++;
        }
        if (latest.teamwork) {
          team += latest.teamwork;
          teamCount++;
        }
      }
    });

    return [
      { skill: "Communication", avg: commCount > 0 ? parseFloat((comm / commCount).toFixed(1)) : 0 },
      { skill: "Problem Solving", avg: probCount > 0 ? parseFloat((prob / probCount).toFixed(1)) : 0 },
      { skill: "Teamwork", avg: teamCount > 0 ? parseFloat((team / teamCount).toFixed(1)) : 0 },
    ];
  }, [filteredStudents]);

  const activityData = useMemo(() => {
    let hacks = 0;
    let workshops = 0;
    let clubs = 0;

    filteredStudents.forEach((s) => {
      s.participations?.forEach((p: any) => {
        const type = p.activity?.type;
        if (type === "HACKATHON" || type === "Hackathons") hacks++;
        if (type === "WORKSHOP" || type === "Workshops") workshops++;
        if (type === "CLUB" || type === "Club Events") clubs++;
      });
    });

    const totalActs = hacks + workshops + clubs;
    return [
      { type: "Hackathons", count: hacks, pct: totalActs > 0 ? Math.round((hacks / totalActs) * 100) : 0 },
      { type: "Workshops", count: workshops, pct: totalActs > 0 ? Math.round((workshops / totalActs) * 100) : 0 },
      { type: "Club Events", count: clubs, pct: totalActs > 0 ? Math.round((clubs / totalActs) * 100) : 0 },
    ];
  }, [filteredStudents]);

  return (
    <div className="flex flex-col gap-6 animate-[fadeInUp_0.35s_ease_both]">
      {/* Sticky Filter Header */}
      <div className="sticky-section">
        <div className="glass-card rounded-[18px] px-8 py-7 relative overflow-hidden flex items-end justify-between min-h-[100px] shadow-[0_8px_30px_rgba(0,0,0,0.05)]">
          <div className="absolute inset-0 font-[var(--font-secondary)] text-[6rem] font-extrabold text-[rgba(0,0,0,0.02)] flex items-center pl-3 tracking-[0.1em] pointer-events-none overflow-hidden whitespace-nowrap select-none">
            ECSIS
          </div>

          <div className="relative z-[1]">
            <span className="inline-block font-[var(--font-secondary)] text-[0.73rem] text-black bg-[var(--lime)] px-2 py-[2px] rounded-[20px] tracking-[0.08em] uppercase font-bold mb-2">
              Engineering College Intelligence
            </span>
            <h1 className="text-[1.9rem] font-extrabold text-[var(--grey-1)] leading-[1.15] tracking-[-0.02em]">
              Admin Dashboard
              <br />
              <span className="text-[var(--lime)]">Global Analytics Overview</span>
            </h1>
          </div>

          <div className="relative z-[1] text-right">
            <div className="font-[var(--font-secondary)] text-[0.73rem] text-[var(--grey-3)] tracking-[0.14em] uppercase leading-[1.6]">
              True Mastery
              <br />
              <strong className="text-[var(--lime)] text-[0.78rem]">Can&apos;t Be Programmed</strong>
            </div>

            <div className="flex items-center gap-1.5 mt-2.5 justify-end">
              <Filter size={12} className="text-[var(--grey-3)]" />
              <SPHRSelect label="Dept" options={deptOptions} value={dept} onChange={setDept} />
              <SPHRSelect label="Year" options={yearOptions} value={year} onChange={setYear} />
              <SPHRSelect label="Sem" options={semOptions} value={sem} onChange={setSem} />
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        {(dept !== "All" || year !== "All" || sem !== "All") && (
          <div className="mt-3 flex items-center flex-wrap gap-2">
            <span className="text-[0.73rem] text-[var(--grey-3)] font-[var(--font-secondary)] uppercase tracking-[0.06em] font-semibold">Active:</span>
            {dept !== "All" && (
              <div className="filter-pill">
                {dept}
                <button
                  onClick={() => setDept("All")}
                  className="text-[var(--grey-3)] hover:text-[var(--lime)] transition"
                  aria-label="Clear department filter"
                >
                  <XIcon size={12} />
                </button>
              </div>
            )}
            {year !== "All" && (
              <div className="filter-pill">
                {year}
                <button
                  onClick={() => setYear("All")}
                  className="text-[var(--grey-3)] hover:text-[var(--lime)] transition"
                  aria-label="Clear year filter"
                >
                  <XIcon size={12} />
                </button>
              </div>
            )}
            {sem !== "All" && (
              <div className="filter-pill">
                {sem}
                <button
                  onClick={() => setSem("All")}
                  className="text-[var(--grey-3)] hover:text-[var(--lime)] transition"
                  aria-label="Clear semester filter"
                >
                  <XIcon size={12} />
                </button>
              </div>
            )}
            <button
              onClick={() => {
                setDept("All");
                setYear("All");
                setSem("All");
              }}
              className="ml-2 px-3 py-1 text-[0.7rem] font-[var(--font-secondary)] text-[var(--grey-3)] hover:text-[var(--lime)] border border-[var(--border)] rounded-lg transition uppercase tracking-[0.05em]"
            >
              Reset All
            </button>
          </div>
        )}
      </div>

      <div>
        <SectionLabel num="//1" title="Key Performance Indicators" />
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {loading ? (
            <>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonStatCard key={i} />
              ))}
            </>
          ) : (
            <>
              <div className="card-hover">
                <StatCard title="Total Students" value={totalStudents} icon={Users} color="indigo" subtitle="Across all depts" trend={{ value: 0.0, label: "Live data" }} num="01" />
              </div>
              <div className="card-hover">
                <StatCard title="Average CGPA" value={avgCgpa} icon={TrendingUp} color="lime" subtitle="Current semester" trend={{ value: 0.0, label: "Live data" }} num="02" />
              </div>
              <div className="card-hover">
                <StatCard title="At-Risk Students" value={totalAtRisk} icon={AlertTriangle} color="red" subtitle="Need intervention" trend={{ value: 0.0, label: "Live data" }} num="03" />
              </div>
              <div className="card-hover">
                <StatCard title="Pass Percentage" value={`${passPercent}%`} icon={CheckCircle} color="green" subtitle="Projected pass" trend={{ value: 0.0, label: "Live data" }} num="04" />
              </div>
              <div className="card-hover">
                <StatCard title="Avg Attendance" value={`${avgAttendance}%`} icon={CalendarCheck} color="lime" subtitle="Current semester" trend={{ value: 0.0, label: "Live data" }} num="05" />
              </div>
              <div className="card-hover">
                <StatCard title="Arrear Percentage" value={`${arrearPercent}%`} icon={BookX} color="red" subtitle="Students with arrears" trend={{ value: 0.0, label: "Live data" }} num="06" />
              </div>
            </>
          )}
        </div>
      </div>

      <div>
        <SectionLabel num="//2" title="CGPA Trends & Risk Distribution" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <Card className="card-hover">
                <CardTitle>CGPA Trend by Department</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={cgpaTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[6, 9]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <Tooltip {...TooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                      {(["CSE", "IT"] as const).map((d, i) => (
                        <Line key={d} type="monotone" dataKey={d} stroke={DEPT_COLORS[i]} strokeWidth={2} dot={false} />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="card-hover">
                <CardTitle>Risk Level Distribution</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={riskDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        innerRadius={50}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={{ stroke: "rgba(0,0,0,0.15)" }}
                      >
                        {riskDistribution.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} stroke="rgba(0,0,0,0.5)" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip {...TooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      <div>
        <SectionLabel num="//3" title="Department Stats & Soft Skills" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <Card className="card-hover">
                <CardTitle>Pass % by Department</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={filteredDept}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="dept" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <Tooltip {...TooltipStyle} />
                      <Bar dataKey="passPercent" fill="#0f766e" radius={[3, 3, 0, 0]} name="Pass %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="card-hover">
                <CardTitle>Avg Soft Skill Scores</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={skillData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                      <XAxis type="number" domain={[0, 10]} tickFormatter={(v) => `${v}/10`} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="skill" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} width={120} axisLine={false} tickLine={false} />
                      <Tooltip {...TooltipStyle} formatter={(v: any) => [`${v} / 10`, "Score"]} />
                      <Bar dataKey="avg" fill="#f97316" radius={[0, 3, 3, 0]} name="Score" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      <div>
        <SectionLabel num="//4" title="Activity Participation & At-Risk Students" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonTable />
            </>
          ) : (
            <>
              <Card className="card-hover">
                <div className="flex items-center gap-2 mb-4">
                  <Activity size={16} className="text-[var(--lime)]" />
                  <h2 className="text-[1.03rem] font-bold text-[var(--grey-1)]">Activity Participation Rate</h2>
                </div>
                <div className="flex flex-col gap-4">
                  {activityData.map((a) => (
                    <div key={a.type} className="opacity-0 animate-[fadeInUp_0.4s_ease_forwards_300ms]">
                      <div className="flex justify-between mb-1.5">
                        <span className="text-[0.93rem] text-[var(--grey-1)]">{a.type}</span>
                        <span className="font-[var(--font-secondary)] text-[0.8rem] text-[var(--grey-1)] font-bold">
                          {a.count} <span className="text-[var(--grey-3)]">({a.pct}%)</span>
                        </span>
                      </div>
                      <progress className="w-full h-[6px] rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-[var(--grey-4)] [&::-webkit-progress-value]:bg-[var(--lime)] [&::-moz-progress-bar]:bg-[var(--lime)]" value={a.pct} max={100} />
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="card-hover">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle size={16} className="text-red-400" />
                  <h2 className="text-[1.03rem] font-bold text-[var(--grey-1)]">Students Needing Attention</h2>
                </div>
                {atRiskStudents.length === 0 ? (
                  <div className="text-center py-8 text-[var(--grey-3)]">
                    <p className="text-[0.9rem]">No students at risk 🎉</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[0.95rem]">
                      <thead>
                        <tr>
                          {["Name", "Dept", "CGPA", "Risk"].map((h) => (
                            <th key={h} className="text-left px-2 py-1.5 font-[var(--font-secondary)] text-[0.73rem] text-[var(--grey-3)] tracking-[0.08em] uppercase border-b border-[var(--border)] font-normal">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {atRiskStudents.map((s) => (
                          <tr key={s.id} className="table-row-hover border-b border-[var(--border)] opacity-0 animate-[fadeInUp_0.4s_ease_forwards_200ms]">
                            <td className="px-2 py-2.5 font-semibold text-[var(--grey-1)]">{s.name}</td>
                            <td className="px-2 py-2.5 text-[var(--grey-3)] font-[var(--font-secondary)] text-[0.83rem]">
                              {s.dept?.name}-Y{s.year?.id}
                            </td>
                            <td className="px-2 py-2.5 font-[var(--font-secondary)] text-[var(--white)] font-bold">
                              {s.predictions?.[0]?.predicted_sgpa ?? "N/A"}
                            </td>
                            <td className="px-2 py-2.5"><RiskBadge level={s.predictions?.[0]?.risk_level ?? "HIGH"} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>

      <div>
        <SectionLabel num="//5" title="Attendance Comparison by Department" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <Card className="card-hover">
                <CardTitle>Attendance Trend by Department</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={attendanceComparison?.chartData || []}>
                      <defs>
                        {Object.entries(DEPT_COLOR_MAP).map(([department, color]) => (
                          <linearGradient key={department} id={`attn-grad-${department}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="sem" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[50, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <Tooltip {...TooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: "14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600, color: "var(--grey-1)" }} />
                      {Object.entries(DEPT_COLOR_MAP).map(([department, color]) => (
                        <Area key={department} type="monotone" dataKey={department} stroke={color} strokeWidth={2} fill={`url(#attn-grad-${department})`} dot={false} />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="card-hover">
                <CardTitle>Avg Attendance by Department</CardTitle>
                <div className="chart-animate">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={attendanceComparison?.deptAverages || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="dept" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[50, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                      <Tooltip {...TooltipStyle} />
                      <Bar dataKey="avgAttendance" name="Avg %" radius={[4, 4, 0, 0]}>
                        {(attendanceComparison?.deptAverages || []).map((entry: any, i: number) => (
                          <Cell key={i} fill={DEPT_COLOR_MAP[entry.dept] || DEPT_COLORS[i % DEPT_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
