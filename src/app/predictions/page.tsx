"use client";

import { useState } from "react";
import RiskBadge from "@/components/RiskBadge";
import { Brain, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

type Row = any;

const riskColor = (level: string) =>
  level === "HIGH" ? "#f87171" : level === "MEDIUM" ? "#fbbf24" : "#49c5b6";

const riskTextClass = (level: string) =>
  level === "HIGH" ? "text-red-400" : level === "MEDIUM" ? "text-amber-400" : "text-[var(--lime)]";

const sourceBadgeClass = (source: string) =>
  source === "gemini"
    ? "bg-[rgba(73,197,182,0.08)] border border-[rgba(73,197,182,0.3)] text-[var(--lime)]"
    : "bg-[rgba(148,163,184,0.15)] border border-[rgba(148,163,184,0.35)] text-[var(--grey-2)]";

const iaTrendClass = (ia1: number, ia3: number) => (ia3 > ia1 ? "text-[var(--lime)]" : "text-red-400");

const TooltipStyle = {
  contentStyle: {
    background: "#ffffff",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    border: "1px solid rgba(73,197,182,0.2)",
    borderRadius: "6px",
    fontSize: "13px",
    fontFamily: "var(--font-secondary, monospace)",
    fontWeight: 600,
    color: "#111827",
  },
  labelStyle: { color: "var(--lime)", fontWeight: 700 },
  cursor: { fill: "rgba(0,0,0,0.04)" },
};

const selectClass =
  "font-[var(--font-secondary)] text-[0.8rem] tracking-[0.05em] bg-[var(--black-card)] border border-[var(--border)] rounded px-2.5 py-1.5 text-[var(--grey-1)] outline-none";

export default function PredictionsPage() {
  const [dept, setDept] = useState("All");
  const [year, setYear] = useState("All");
  const [sem, setSem] = useState("1");
  const [results, setResults] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  const semsByYear: Record<string, string[]> = {
    All: ["1", "2", "3", "4", "5", "6", "7", "8"],
    "1": ["1", "2"],
    "2": ["1", "2", "3", "4"],
    "3": ["1", "2", "3", "4", "5", "6"],
    "4": ["1", "2", "3", "4", "5", "6", "7", "8"],
  };

  function handleYearChange(y: string) {
    setYear(y);
    const valid = semsByYear[y];
    if (!valid.includes(sem)) setSem(valid[0]);
  }

  async function runPredictions() {
    setRunning(true);
    setError("");
    try {
      const studRes = await fetch("/api/students");
      if (!studRes.ok) throw new Error("Failed to fetch students");
      const allStudents: any[] = await studRes.json();

      const marksRes = await fetch(`/api/marks?semId=${sem}`);
      if (!marksRes.ok) throw new Error("Failed to fetch marks");
      const allMarks: any[] = await marksRes.json();

      const marksByStudent: Record<number, { ia1: number[]; ia2: number[]; ia3: number[] }> = {};
      for (const m of allMarks) {
        const sid = m.student_id ?? m.student?.id;
        if (!sid) continue;
        if (!marksByStudent[sid]) marksByStudent[sid] = { ia1: [], ia2: [], ia3: [] };
        marksByStudent[sid].ia1.push(m.ia1 ?? 0);
        marksByStudent[sid].ia2.push(m.ia2 ?? 0);
        marksByStudent[sid].ia3.push(m.ia3 ?? 0);
      }

      const avg = (arr: number[]) =>
        arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;

      const filtered = allStudents.filter((s) => {
        const deptOk = dept === "All" || s.dept?.name === dept;
        const yearOk = year === "All" || String(s.year?.id) === year;
        return deptOk && yearOk;
      });

      if (filtered.length === 0) {
        setError("No students found for the selected filters.");
        setRunning(false);
        return;
      }

      const requestRows: any[] = [];
      for (const s of filtered) {
        const m = marksByStudent[s.id];
        const ia1 = m ? avg(m.ia1) : 0;
        const ia2 = m ? avg(m.ia2) : 0;
        const ia3 = m ? avg(m.ia3) : 0;

        const cgpaList: { sgpa: number }[] = s.cgpaRecords ?? [];
        const prevSgpa = cgpaList.length ? cgpaList[cgpaList.length - 1].sgpa : undefined;

        const skillScore = s.softSkills?.[0]?.overall_score ?? undefined;
        const activityPoints = (s.participations ?? []).reduce((sum: number, p: any) => sum + (p.points ?? 0), 0);

        requestRows.push({
          studentId: s.id,
          semId: parseInt(sem, 10),
          studentName: s.name,
          deptName: s.dept?.name ?? "-",
          ia1,
          ia2,
          ia3,
          previousSgpa: prevSgpa,
          skillScore,
          activityPoints,
        });
      }

      const predRes = await fetch("/api/predictions/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestRows),
      });

      if (!predRes.ok) {
        const errPayload = await predRes.json().catch(() => ({}));
        throw new Error(errPayload?.error ?? "Failed to run AI predictions");
      }

      const predPayload = await predRes.json();
      const rows: Row[] = (predPayload?.results ?? []).map((r: any) => ({
        id: r.studentId,
        name: r.studentName ?? `Student ${r.studentId}`,
        dept: r.deptName ?? "-",
        ia1: Math.round(r.ia1 ?? 0),
        ia2: Math.round(r.ia2 ?? 0),
        ia3: Math.round(r.ia3 ?? 0),
        predictedFinalMarks: r.predictedFinalMarks,
        predictedSgpa: r.predictedSgpa,
        predictedCgpaNextSem: r.predictedCgpaNextSem,
        riskScore: r.riskScore,
        riskLevel: r.riskLevel,
        predictionSource: r.predictionSource,
      }));

      setResults(rows);
    } catch (e: any) {
      setError("Failed to load data: " + (e?.message ?? e));
    } finally {
      setRunning(false);
    }
  }

  const highRisk = results.filter((r) => r.riskLevel === "HIGH");

  return (
    <div className="flex flex-col gap-6 animate-[fadeInUp_0.35s_ease_both]">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--lime)] tracking-[0.08em] font-bold">{"//"}</span>
            <h1 className="font-[var(--font-secondary)] text-[1.15rem] font-bold text-[var(--white)] tracking-[0.08em] uppercase">Predictions & Analytics</h1>
          </div>
          <p className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--grey-3)] tracking-[0.05em]">AI-driven performance predictions using IA trend, SGPA history & skill scores.</p>
        </div>

        <button
          onClick={runPredictions}
          disabled={running}
          className={`flex items-center gap-2 font-[var(--font-secondary)] text-[0.8rem] font-bold tracking-[0.06em] uppercase px-4 py-2 border-0 rounded cursor-pointer transition-opacity ${running ? "bg-[var(--grey-4)] text-black opacity-80" : "bg-[var(--lime)] text-black"}`}
        >
          {running ? <RefreshCw size={14} className="animate-spin" /> : <Brain size={14} />}
          {running ? "Running..." : "Run Predictions"}
        </button>
      </div>

      <div className="bg-[var(--black-card)] border border-[var(--border)] rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] px-5 py-4 flex gap-5 items-end flex-wrap">
        {[
          { label: "Department", val: dept, onChange: (v: string) => setDept(v), opts: ["All", "CSE", "IT"].map((v) => ({ v, l: v })) },
          { label: "Year", val: year, onChange: handleYearChange, opts: [{ v: "All", l: "All" }, { v: "1", l: "Year 1" }, { v: "2", l: "Year 2" }, { v: "3", l: "Year 3" }, { v: "4", l: "Year 4" }] },
          { label: "Semester", val: sem, onChange: (v: string) => setSem(v), opts: semsByYear[year].map((n) => ({ v: n, l: `Sem ${n}` })) },
        ].map(({ label, val, onChange, opts }) => {
          const selectId = `pred-filter-${label.toLowerCase().replace(/\s+/g, "-")}`;
          return (
            <div key={label}>
              <label htmlFor={selectId} className="font-[var(--font-secondary)] text-[0.7rem] text-[var(--grey-3)] tracking-[0.08em] uppercase block mb-1">{label}</label>
              <select id={selectId} aria-label={label} title={label} value={val} onChange={(e) => onChange(e.target.value)} className={selectClass}>
                {opts.map((o) => (
                  <option key={o.v} value={o.v}>{o.l}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      {error && <div className="bg-[rgba(239,68,68,0.08)] border border-[rgba(239,68,68,0.3)] rounded-lg px-4 py-3 font-[var(--font-secondary)] text-[0.82rem] text-red-400">{error}</div>}

      {results.length === 0 && (
        <div className="bg-[var(--black-card)] border border-[var(--border)] rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] px-5 py-14 text-center">
          <Brain size={40} className="text-[var(--grey-4)] mx-auto mb-3" />
          <p className="text-[1.03rem] font-semibold text-[var(--grey-1)]">Select filters and click <span className="text-[var(--lime)] font-[var(--font-secondary)]">Run Predictions</span></p>
          <p className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--grey-3)] mt-1.5 tracking-[0.04em]">The engine uses IA trend, previous SGPA, soft skill score, and activity points.</p>
        </div>
      )}

      {results.length > 0 && (
        <>
          <div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--lime)] tracking-[0.08em] font-bold">{"//1"}</span>
              <span className="text-[0.87rem] font-semibold text-[var(--grey-1)] tracking-[0.06em] uppercase border-b border-dashed border-[var(--border-mid)] flex-1 pb-[2px]">Risk Score by Student</span>
            </div>
            <div className="bg-[var(--black-card)] border border-[var(--border)] rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-5">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={results} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                  <XAxis dataKey="name" tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 14, fill: "var(--grey-1)", fontFamily: "var(--font-secondary, monospace)", fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip {...TooltipStyle} formatter={(v) => [`${v}`, "Risk Score"]} />
                  <Bar dataKey="riskScore" radius={[3, 3, 0, 0]}>
                    {results.map((r, i) => <Cell key={i} fill={riskColor(r.riskLevel)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--lime)] tracking-[0.08em] font-bold">{"//2"}</span>
              <span className="text-[0.87rem] font-semibold text-[var(--grey-1)] tracking-[0.06em] uppercase border-b border-dashed border-[var(--border-mid)] flex-1 pb-[2px]">Prediction Results - Semester {sem}</span>
            </div>
            <div className="bg-[var(--black-card)] border border-[var(--border)] rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[0.95rem]">
                  <thead>
                    <tr className="bg-[var(--black-soft)] border-b border-[var(--border)]">
                      {["Student", "Dept", "IA Trend", "Pred. Final", "Pred. SGPA", "Pred. CGPA+1", "Source", "Risk Score", "Risk"].map((h) => (
                        <th key={h} className="text-left px-3.5 py-2.5 font-[var(--font-secondary)] text-[0.73rem] text-[var(--grey-3)] tracking-[0.08em] uppercase font-normal whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.id} className="border-b border-[var(--border)] transition hover:bg-black/[0.02]">
                        <td className="px-3.5 py-2.5 font-semibold text-[var(--grey-1)]">{r.name}</td>
                        <td className="px-3.5 py-2.5">
                          <span className="bg-[rgba(73,197,182,0.08)] text-[var(--lime)] border border-[rgba(73,197,182,0.2)] font-[var(--font-secondary)] text-[0.75rem] font-bold px-1.5 py-0.5 rounded tracking-[0.06em]">{r.dept}</span>
                        </td>
                        <td className="px-3.5 py-2.5 font-[var(--font-secondary)] text-[0.83rem] text-[var(--grey-1)]">
                          {r.ia1}/{r.ia2}/{r.ia3}
                          <span className={`ml-1 ${iaTrendClass(r.ia1, r.ia3)}`}>{r.ia3 > r.ia1 ? "?" : "?"}</span>
                        </td>
                        <td className="px-3.5 py-2.5 font-[var(--font-secondary)] font-bold text-[var(--white)]">{r.predictedFinalMarks}</td>
                        <td className="px-3.5 py-2.5 font-[var(--font-secondary)] font-bold text-purple-400">{r.predictedSgpa}</td>
                        <td className="px-3.5 py-2.5 font-[var(--font-secondary)] font-bold text-[var(--lime)]">{r.predictedCgpaNextSem}</td>
                        <td className="px-3.5 py-2.5">
                          <span className={`rounded px-1.5 py-1 text-[0.72rem] font-bold tracking-[0.06em] uppercase font-[var(--font-secondary)] ${sourceBadgeClass(r.predictionSource)}`}>
                            {r.predictionSource === "gemini" ? "Gemini" : "Fallback"}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-2">
                            <progress className="w-[60px] h-[3px] rounded overflow-hidden [&::-webkit-progress-bar]:bg-[var(--grey-4)] [&::-webkit-progress-value]:bg-[var(--lime)] [&::-moz-progress-bar]:bg-[var(--lime)]" value={r.riskScore} max={100} />
                            <span className={`font-[var(--font-secondary)] text-[0.8rem] font-bold ${riskTextClass(r.riskLevel)}`}>{r.riskScore}</span>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5"><RiskBadge level={r.riskLevel} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {highRisk.length > 0 && (
            <div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="font-[var(--font-secondary)] text-[0.77rem] text-red-400 tracking-[0.08em] font-bold">{"//3"}</span>
                <span className="text-[0.87rem] font-semibold text-[var(--grey-1)] tracking-[0.06em] uppercase border-b border-dashed border-red-300/50 flex-1 pb-[2px]">Intervention Required - {highRisk.length} Student(s)</span>
              </div>
              <div className="flex flex-col gap-2">
                {highRisk.map((r) => (
                  <div key={r.id} className="flex items-center justify-between bg-red-500/5 border border-red-400/30 rounded-lg px-4 py-3.5">
                    <div>
                      <p className="font-semibold text-[var(--grey-1)] mb-0.5">
                        {r.name}
                        <span className="font-[var(--font-secondary)] text-[0.8rem] text-[var(--grey-3)] ml-2">({r.dept})</span>
                      </p>
                      <p className="font-[var(--font-secondary)] text-[0.77rem] text-[var(--grey-3)] tracking-[0.04em]">Risk: {r.riskScore} | Pred. SGPA: {r.predictedSgpa} | IA: {r.ia1}{"->"}{r.ia2}{"->"}{r.ia3}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-[var(--font-secondary)] text-[0.77rem] text-red-400 font-bold tracking-[0.05em] mb-0.5">Notify parent/mentor</p>
                      <p className="font-[var(--font-secondary)] text-[0.77rem] text-red-400 font-bold tracking-[0.05em]">Schedule counselling</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
