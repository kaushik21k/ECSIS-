"use client";

import { useState, useEffect } from "react";
import { Plus, Save, Users, Activity } from "lucide-react";

const ACTIVITY_TYPES = ["HACKATHON", "WORKSHOP", "CLUB"];
const ROLES = ["PARTICIPANT", "WINNER", "RUNNER"];

interface ActivityRow { id: number; name: string; type: string; organizer: string; date: string; }
interface SkillRow { studentId: number; communication: number; teamwork: number; leadership: number; problemSolving: number; }

function overall(r: SkillRow) {
  return ((r.communication + r.teamwork + r.leadership + r.problemSolving) / 4).toFixed(2);
}

function typeIcon(t: string) {
  return t === "HACKATHON" ? "💻" : t === "WORKSHOP" ? "📖" : "🏆";
}

export default function ActivitiesPage() {
  const [tab, setTab] = useState<"activities" | "skills">("activities");
  const [students, setStudents] = useState<any[]>([]);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [participations, setParticipations] = useState<any[]>([]);
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [form, setForm] = useState({ name: "", type: "HACKATHON", organizer: "", date: "" });
  const [showForm, setShowForm] = useState(false);
  const [skillsSaved, setSkillsSaved] = useState(false);

  useEffect(() => {
    fetch("/api/students").then(r => r.json()).then((data) => {
      setStudents(data);
      if (data && data.length) {
        setSkills(data.map((s: any) => ({ studentId: s.id, communication: 0, teamwork: 0, leadership: 0, problemSolving: 0 })));
      }
    });
    fetch("/api/activities").then(r => r.json()).then(setActivities);
    fetch("/api/activities/participate").then(r => r.json()).then(setParticipations);
  }, []);

  function addActivity() {
    if (!form.name || !form.organizer || !form.date) return;
    setActivities((p) => [...p, { ...form, id: Date.now() }]);
    setForm({ name: "", type: "HACKATHON", organizer: "", date: "" });
    setShowForm(false);
    fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }).catch(() => { });
  }

  function updateSkill(studentId: number, field: keyof Omit<SkillRow, "studentId">, val: number) {
    setSkills((p) => p.map((r) => r.studentId === studentId ? { ...r, [field]: val } : r));
    setSkillsSaved(false);
  }

  async function saveSkills() {
    await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(skills) }).catch(() => { });
    setSkillsSaved(true);
  }

  return (
    <div className="space-y-6 activities-revamp">
      <div className="glass-card rounded-2xl border border-[var(--border)] p-5">
        <p className="text-[0.72rem] uppercase tracking-[0.12em] font-bold text-[var(--lime)] mb-1">Activity Intelligence</p>
        <h1 className="text-2xl font-bold text-[var(--grey-1)]">Activities & Skills</h1>
        <p className="text-sm text-[var(--grey-3)]">Manage co-curricular activities and student soft skill evaluations with live scoring.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/70 p-1 rounded-xl w-fit border border-[var(--border)] shadow-sm">
        {[{ key: "activities", label: "Activities", icon: Activity }, { key: "skills", label: "Soft Skills", icon: Users }].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key as typeof tab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === key ? "bg-gradient-to-r from-teal-700 to-orange-500 shadow-sm text-white" : "text-[var(--grey-3)] hover:text-[var(--grey-2)]"}`}>
            <Icon className="w-4 h-4" />{label}
          </button>
        ))}
      </div>

      {/* ─── Activities Tab ─── */}
      {tab === "activities" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowForm((p) => !p)}
              className="flex items-center gap-2 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700">
              <Plus className="w-4 h-4" /> Add Activity
            </button>
          </div>

          {showForm && (
            <div className="bg-white rounded-xl p-5 border border-indigo-100 shadow-sm grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs text-gray-500 block mb-1">Activity Name</label>
                <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" placeholder="e.g. Smart India Hackathon 2026" />
              </div>
              {[
                { label: "Type", field: "type", type: "select", opts: ACTIVITY_TYPES },
                { label: "Organizer", field: "organizer", type: "text" },
                { label: "Date", field: "date", type: "date" },
              ].map(({ label, field, type, opts }) => (
                <div key={field}>
                  <label className="text-xs text-gray-500 block mb-1">{label}</label>
                  {type === "select" ? (
                    <select
                      aria-label={label}
                      title={label}
                      value={(form as Record<string, string>)[field]}
                      onChange={(e) => setForm((p) => ({ ...p, [field]: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                      {opts!.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      aria-label={label}
                      title={label}
                      placeholder={type === "text" ? `Enter ${label.toLowerCase()}` : undefined}
                      type={type}
                      value={(form as Record<string, string>)[field]}
                      onChange={(e) => setForm((p) => ({ ...p, [field]: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  )}
                </div>
              ))}
              <div className="col-span-2 flex justify-end gap-3">
                <button onClick={() => setShowForm(false)} className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2">Cancel</button>
                <button onClick={addActivity} className="bg-indigo-600 text-white text-sm px-5 py-2 rounded-lg hover:bg-indigo-700">Add</button>
              </div>
            </div>
          )}

          <div className="grid gap-4">
            {activities.map((a) => (
              <div key={a.id} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-2xl">{typeIcon(a.type)}</div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">{a.name}</p>
                  <p className="text-xs text-gray-500">{a.type} · Organised by {a.organizer} · {a.date}</p>
                </div>
                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full font-medium">{a.type}</span>
              </div>
            ))}
          </div>

          {/* Participation Table */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 border-b">
              <h2 className="font-semibold text-gray-800">Participation Records</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 border-b bg-gray-50">
                <tr>
                  {["Student", "Activity", "Role", "Position", "Points"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {participations.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-medium text-gray-800">{r.student?.name}</td>
                    <td className="px-4 py-2.5 text-gray-600">{r.activity?.name}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${r.role === "WINNER" ? "bg-yellow-100 text-yellow-700" : r.role === "RUNNER" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                        {r.role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-gray-500">{r.position ?? "—"}</td>
                    <td className="px-4 py-2.5 font-bold text-indigo-600">+{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Soft Skills Tab ─── */}
      {tab === "skills" && (
        <div className="space-y-4">
          {skillsSaved && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3">✅ Soft skill scores saved.</div>
          )}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 border-b flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Soft Skill Evaluations (0 – 10)</h2>
              <button onClick={saveSkills} className="flex items-center gap-2 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700">
                <Save className="w-4 h-4" /> Save Scores
              </button>
            </div>
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 border-b bg-gray-50">
                <tr>
                  {["Student", "Communication", "Teamwork", "Leadership", "Problem Solving", "Overall"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {skills.map((row) => {
                  const st = students.find((s) => s.id === row.studentId);
                  return (
                    <tr key={row.studentId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{st?.name ?? "Unknown"}</td>
                      {(["communication", "teamwork", "leadership", "problemSolving"] as (keyof Omit<SkillRow, "studentId">)[]).map((f) => (
                        <td key={f} className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input type="range" min={0} max={10} step={0.5} value={row[f]}
                              aria-label={`${f} score`}
                              title={`${f} score`}
                              onChange={(e) => updateSkill(row.studentId, f, parseFloat(e.target.value))}
                              className="w-24 accent-indigo-600" />
                            <span className="text-sm font-semibold text-gray-700 w-6">{row[f]}</span>
                          </div>
                        </td>
                      ))}
                      <td className="px-4 py-3 font-bold text-indigo-600">{overall(row)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <style jsx>{`
        .activities-revamp :global(.bg-white) {
          background: var(--black-card) !important;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-color: var(--border) !important;
          box-shadow: 0 16px 28px -24px rgba(15, 23, 42, 0.5) !important;
        }

        .activities-revamp :global(.bg-gray-50),
        .activities-revamp :global(.bg-gray-100) {
          background: rgba(255, 255, 255, 0.62) !important;
        }

        .activities-revamp :global(.text-gray-900),
        .activities-revamp :global(.text-gray-800) {
          color: var(--grey-1) !important;
        }

        .activities-revamp :global(.text-gray-500),
        .activities-revamp :global(.text-gray-600) {
          color: var(--grey-3) !important;
        }

        .activities-revamp :global(.text-indigo-600),
        .activities-revamp :global(.text-indigo-700) {
          color: var(--lime) !important;
        }

        .activities-revamp :global(.bg-indigo-600),
        .activities-revamp :global(.bg-indigo-700) {
          background: linear-gradient(130deg, var(--lime), var(--accent-blue)) !important;
        }

        .activities-revamp :global(.border-gray-100),
        .activities-revamp :global(.border-gray-200),
        .activities-revamp :global(.divide-gray-50) {
          border-color: var(--border) !important;
        }

        .activities-revamp :global(input),
        .activities-revamp :global(select) {
          border-color: var(--border) !important;
          background: rgba(255, 255, 255, 0.78) !important;
        }

        .activities-revamp :global(input:focus),
        .activities-revamp :global(select:focus) {
          box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.18) !important;
          border-color: rgba(15, 118, 110, 0.45) !important;
        }
      `}</style>
    </div>
  );
}
