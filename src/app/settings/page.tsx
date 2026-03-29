"use client";

import { useState, useEffect } from "react";
import { Plus, ChevronDown, ChevronUp, Trash2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="glass-card rounded-2xl border border-[var(--border)] overflow-hidden">
      <button onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/60 transition-colors">
        <span className="font-semibold text-[var(--grey-1)] tracking-[0.01em]">{title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-[var(--grey-3)]" /> : <ChevronDown className="w-4 h-4 text-[var(--grey-3)]" />}
      </button>
      {open && <div className="px-5 pb-5 border-t border-[var(--border)]">{children}</div>}
    </div>
  );
}

function Err({ msg }: { msg: string }) {
  if (!msg) return null;
  return <p className="text-red-600 text-xs mt-1 mb-2">{msg}</p>;
}

export default function SettingsPage() {
  const { user: authUser } = useAuth();
  const isAdmin = authUser?.role === "admin";

  const [depts, setDepts]         = useState<any[]>([]);
  const [classes, setClasses]     = useState<any[]>([]);
  const [subjects, setSubjects]   = useState<any[]>([]);
  const [advisors, setAdvisors]   = useState<any[]>([]);
  const [sysUsers, setSysUsers]   = useState<any[]>([]);
  const [loaded, setLoaded]       = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/departments").then(r => r.json()),
      fetch("/api/classes").then(r => r.json()),
      fetch("/api/subjects").then(r => r.json()),
      fetch("/api/class-advisors").then(r => r.json()).catch(() => []),
      fetch("/api/users").then(r => r.json()).catch(() => []),
    ]).then(([d, c, s, a, u]) => {
      setDepts(d);
      setClasses(c);
      setSubjects(s);
      setAdvisors(Array.isArray(a) ? a : []);
      setSysUsers(Array.isArray(u) ? u : []);
      setLoaded(true);
    });
  }, []);

  const [dName, setDName] = useState("");
  const [dHod, setDHod]   = useState("");
  const [dErr, setDErr]   = useState("");
  const [dBusy, setDBusy] = useState(false);

  async function addDept() {
    if (!dName.trim() || !dHod.trim()) { setDErr("Both fields are required"); return; }
    setDBusy(true); setDErr("");
    try {
      const res  = await fetch("/api/departments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: dName.trim(), hodName: dHod.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add department");
      setDepts(p => [...p, data]);
      setDName(""); setDHod("");
    } catch (e: any) { setDErr(e.message); }
    finally { setDBusy(false); }
  }

  async function delDept(id: number) {
    await fetch("/api/departments", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setDepts(p => p.filter(x => x.id !== id));
  }

  const [cName, setCName]     = useState("");
  const [cDeptId, setCDeptId] = useState(0);
  const [cYear, setCYear]     = useState(1);
  const [cErr, setCErr]       = useState("");
  const [cBusy, setCBusy]     = useState(false);

  useEffect(() => { if (depts.length > 0 && cDeptId === 0) setCDeptId(depts[0].id); }, [depts, cDeptId]);

  async function addClass() {
    if (!cName.trim()) { setCErr("Class name is required"); return; }
    if (!cDeptId)      { setCErr("Select a department");   return; }
    setCBusy(true); setCErr("");
    try {
      const res  = await fetch("/api/classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: cName.trim(), deptId: cDeptId, yearId: cYear }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add class");
      const dept = depts.find(d => d.id === cDeptId);
      setClasses(p => [...p, { ...data, dept, year: { id: cYear } }]);
      setCName("");
    } catch (e: any) { setCErr(e.message); }
    finally { setCBusy(false); }
  }

  async function delClass(id: number) {
    await fetch("/api/classes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setClasses(p => p.filter(x => x.id !== id));
  }

  // ── Class Advisors state ──
  const [aClassId, setAClassId]   = useState(0);
  const [aName, setAName]         = useState("");
  const [aEmail, setAEmail]       = useState("");
  const [aErr, setAErr]           = useState("");
  const [aBusy, setABusy]         = useState(false);

  useEffect(() => { if (classes.length > 0 && aClassId === 0) setAClassId(classes[0].id); }, [classes, aClassId]);

  async function saveAdvisor() {
    if (!aName.trim()) { setAErr("Advisor name is required"); return; }
    if (!aClassId)     { setAErr("Select a class");           return; }
    setABusy(true); setAErr("");
    try {
      const res  = await fetch("/api/class-advisors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ classId: aClassId, advisorName: aName.trim(), advisorEmail: aEmail.trim() || null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save advisor");
      const cls = classes.find(c => c.id === aClassId);
      setAdvisors(p => { const exists = p.findIndex(x => x.class_id === aClassId); const entry = { ...data, class: cls }; return exists >= 0 ? p.map(x => x.class_id === aClassId ? entry : x) : [...p, entry]; });
      setAName(""); setAEmail("");
    } catch (e: any) { setAErr(e.message); }
    finally { setABusy(false); }
  }

  async function removeAdvisor(classId: number) {
    await fetch("/api/class-advisors", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ classId }) });
    setAdvisors(p => p.filter(x => x.class_id !== classId));
  }

  const [sName, setSName]       = useState("");
  const [sDeptId, setSDeptId]   = useState(0);
  const [sSem, setSSem]         = useState(1);
  const [sCredits, setSCredits] = useState(3);
  const [sErr, setSErr]         = useState("");
  const [sBusy, setSBusy]       = useState(false);

  useEffect(() => { if (depts.length > 0 && sDeptId === 0) setSDeptId(depts[0].id); }, [depts, sDeptId]);

  async function addSubject() {
    if (!sName.trim()) { setSErr("Subject name is required"); return; }
    if (!sDeptId)      { setSErr("Select a department");      return; }
    setSBusy(true); setSErr("");
    try {
      const res  = await fetch("/api/subjects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: sName.trim(), deptId: sDeptId, semId: sSem, credits: sCredits }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add subject");
      const dept = depts.find(d => d.id === sDeptId);
      setSubjects(p => [...p, { ...data, dept, semester: { id: sSem } }]);
      setSName("");
    } catch (e: any) { setSErr(e.message); }
    finally { setSBusy(false); }
  }

  async function delSubject(id: number) {
    await fetch("/api/subjects", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setSubjects(p => p.filter(x => x.id !== id));
  }

  // ── Users management ──
  const [uName, setUName]       = useState("");
  const [uEmail, setUEmail]     = useState("");
  const [uPw, setUPw]           = useState("");
  const [uRole, setURole]       = useState<"admin"|"hod"|"staff">("staff");
  const [uDeptId, setUDeptId]   = useState(0);
  const [uClassId, setUClassId] = useState(0);
  const [uErr, setUErr]         = useState("");
  const [uBusy, setUBusy]       = useState(false);

  useEffect(() => { if (depts.length > 0 && uDeptId === 0) setUDeptId(depts[0].id); }, [depts, uDeptId]);
  useEffect(() => { if (classes.length > 0 && uClassId === 0) setUClassId(classes[0].id); }, [classes, uClassId]);

  async function addUser() {
    if (!uName.trim() || !uEmail.trim() || !uPw.trim()) { setUErr("Name, email and password are required"); return; }
    setUBusy(true); setUErr("");
    try {
      const res  = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: uName.trim(), email: uEmail.trim(), password: uPw, role: uRole, deptId: uRole !== "admin" ? uDeptId : null, classId: uRole === "staff" ? uClassId : null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      setSysUsers(p => [...p, data]);
      setUName(""); setUEmail(""); setUPw("");
    } catch (e: any) { setUErr(e.message); }
    finally { setUBusy(false); }
  }

  async function delUser(userId: string) {
    await fetch("/api/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) });
    setSysUsers(p => p.filter(x => x.id !== userId));
  }

  if (!loaded) return <div className="text-[var(--grey-3)] text-sm p-8">Loading...</div>;

  return (
    <div className="space-y-5 max-w-5xl settings-revamp">
      <div className="glass-card rounded-2xl border border-[var(--border)] p-5">
        <p className="text-[0.72rem] uppercase tracking-[0.12em] font-bold text-[var(--lime)] mb-1">System Configuration</p>
        <h1 className="text-2xl font-bold text-[var(--grey-1)]">Settings</h1>
        <p className="text-sm text-[var(--grey-3)]">Manage academic structure, access controls, and class operations.</p>
      </div>

      {/* ── Users Management (Admin only) ── */}
      {isAdmin && (
        <Section title="Users & Access">
          <div className="flex gap-3 mt-4 flex-wrap">
            <input placeholder="Full name" value={uName} onChange={e => setUName(e.target.value)}
              className="flex-1 min-w-36 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            <input placeholder="Email" type="email" value={uEmail} onChange={e => setUEmail(e.target.value)}
              className="flex-1 min-w-40 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            <input placeholder="Password" type="password" value={uPw} onChange={e => setUPw(e.target.value)}
              className="w-36 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            <select aria-label="Role" value={uRole} onChange={e => setURole(e.target.value as any)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
              <option value="admin">Admin</option>
              <option value="hod">HoD</option>
              <option value="staff">Staff</option>
            </select>
            {uRole !== "admin" && (
              <select aria-label="Department" value={uDeptId} onChange={e => setUDeptId(Number(e.target.value))}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            )}
            {uRole === "staff" && (
              <select aria-label="Class" value={uClassId} onChange={e => setUClassId(Number(e.target.value))}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                {classes.filter(c => c.dept_id === uDeptId).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <button onClick={addUser} disabled={uBusy}
              className="flex items-center gap-1 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap">
              <Plus className="w-4 h-4" /> {uBusy ? "Creating..." : "Create User"}
            </button>
          </div>
          <Err msg={uErr} />
          <table className="w-full text-sm mt-3">
            <thead className="text-xs text-gray-400 border-b">
              <tr><th className="text-left pb-2 pr-4">Name</th><th className="text-left pb-2 pr-4">Email</th><th className="text-left pb-2 pr-4">Role</th><th className="text-left pb-2 pr-4">Dept</th><th className="text-left pb-2">Class</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sysUsers.length === 0 && <tr><td colSpan={6} className="py-4 text-center text-gray-400 text-xs">No users yet — create the first account above</td></tr>}
              {sysUsers.map(u => (
                <tr key={u.id}>
                  <td className="py-2.5 font-semibold text-gray-800 flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />{u.name}</td>
                  <td className="py-2.5 text-gray-500">{u.email || "-"}</td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${ u.role === "admin" ? "bg-indigo-50 text-indigo-600" : u.role === "hod" ? "bg-amber-50 text-amber-600" : "bg-teal-50 text-teal-600" }`}>{u.role.toUpperCase()}</span>
                  </td>
                  <td className="py-2.5 text-gray-500">{u.dept?.name || "-"}</td>
                  <td className="py-2.5 text-gray-500">{u.class?.name || "-"}</td>
                  <td className="py-2.5 text-right">
                    {u.id !== authUser?.id && (
                      <button aria-label="Delete" onClick={() => delUser(u.id)} className="text-gray-300 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      <Section title="Departments">
        <div className="flex gap-3 mt-4">
          <input placeholder="Dept name (e.g. AI)" value={dName} onChange={e => setDName(e.target.value)} onKeyDown={e => e.key === "Enter" && addDept()}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <input placeholder="HoD Name" value={dHod} onChange={e => setDHod(e.target.value)} onKeyDown={e => e.key === "Enter" && addDept()}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <button onClick={addDept} disabled={dBusy}
            className="flex items-center gap-1 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap">
            <Plus className="w-4 h-4" /> {dBusy ? "Saving..." : "Add"}
          </button>
        </div>
        <Err msg={dErr} />
        <table className="w-full text-sm mt-3">
          <thead className="text-xs text-gray-400 border-b">
            <tr><th className="text-left pb-2">Department</th><th className="text-left pb-2">Head of Department</th><th /></tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {depts.map(d => (
              <tr key={d.id}>
                <td className="py-2.5 font-semibold text-gray-800">{d.name}</td>
                <td className="py-2.5 text-gray-600">{d.hod_name || d.hodName}</td>
                <td className="py-2.5 text-right">
                  <button aria-label="Delete" onClick={() => delDept(d.id)} className="text-gray-300 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Classes">
        <div className="flex gap-3 mt-4 flex-wrap">
          <input placeholder="Class name (e.g. CSE-4A)" value={cName} onChange={e => setCName(e.target.value)} onKeyDown={e => e.key === "Enter" && addClass()}
            className="flex-1 min-w-40 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <select aria-label="Department" value={cDeptId} onChange={e => setCDeptId(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select aria-label="Year" value={cYear} onChange={e => setCYear(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
          </select>
          <button onClick={addClass} disabled={cBusy}
            className="flex items-center gap-1 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap">
            <Plus className="w-4 h-4" /> {cBusy ? "Saving..." : "Add"}
          </button>
        </div>
        <Err msg={cErr} />
        <div className="flex flex-wrap gap-2 mt-2">
          {classes.map(c => (
            <div key={c.id} className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-sm">
              <span className="font-medium text-gray-800">{c.name}</span>
              <span className="text-gray-400 text-xs">Y{c.year?.id || c.year_id}</span>
              <button aria-label="Delete" onClick={() => delClass(c.id)} className="text-gray-300 hover:text-red-400">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Class Advisors">
        <div className="flex gap-3 mt-4 flex-wrap">
          <select aria-label="Class" value={aClassId} onChange={e => setAClassId(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 min-w-40">
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input placeholder="Advisor name (e.g. Dr. Priya)" value={aName} onChange={e => setAName(e.target.value)} onKeyDown={e => e.key === "Enter" && saveAdvisor()}
            className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <input placeholder="Email (optional)" value={aEmail} onChange={e => setAEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && saveAdvisor()}
            className="flex-1 min-w-40 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <button onClick={saveAdvisor} disabled={aBusy}
            className="flex items-center gap-1 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap">
            <Plus className="w-4 h-4" /> {aBusy ? "Saving..." : "Assign"}
          </button>
        </div>
        <Err msg={aErr} />
        <table className="w-full text-sm mt-3">
          <thead className="text-xs text-gray-400 border-b">
            <tr>
              <th className="text-left pb-2 pr-4">Class</th>
              <th className="text-left pb-2 pr-4">Dept</th>
              <th className="text-left pb-2 pr-4">Year</th>
              <th className="text-left pb-2 pr-4">Advisor</th>
              <th className="text-left pb-2">Email</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {advisors.length === 0 && (
              <tr><td colSpan={6} className="py-4 text-center text-gray-400 text-xs">No advisors assigned yet</td></tr>
            )}
            {advisors.map(a => (
              <tr key={a.id}>
                <td className="py-2.5 font-semibold text-gray-800">{a.class?.name ?? "-"}</td>
                <td className="py-2.5 text-gray-500">{a.class?.dept?.name ?? "-"}</td>
                <td className="py-2.5 text-gray-500">Year {a.class?.year?.id ?? "-"}</td>
                <td className="py-2.5 font-medium text-gray-800">{a.advisor_name}</td>
                <td className="py-2.5 text-gray-500">{a.advisor_email || <span className="text-gray-300">—</span>}</td>
                <td className="py-2.5 text-right">
                  <button aria-label="Remove" onClick={() => removeAdvisor(a.class_id)} className="text-gray-300 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Subjects">
        <div className="flex gap-3 mt-4 mb-1 flex-wrap">
          <input placeholder="Subject name" value={sName} onChange={e => setSName(e.target.value)} onKeyDown={e => e.key === "Enter" && addSubject()}
            className="flex-1 min-w-40 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <select aria-label="Department" value={sDeptId} onChange={e => setSDeptId(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select aria-label="Semester" value={sSem} onChange={e => setSSem(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <select aria-label="Credits" value={sCredits} onChange={e => setSCredits(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {[1, 2, 3, 4, 5].map(c => <option key={c} value={c}>{c} credits</option>)}
          </select>
          <button onClick={addSubject} disabled={sBusy}
            className="flex items-center gap-1 bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap">
            <Plus className="w-4 h-4" /> {sBusy ? "Saving..." : "Add"}
          </button>
        </div>
        <Err msg={sErr} />
        <table className="w-full text-sm mt-2">
          <thead className="text-xs text-gray-400 border-b">
            <tr>{["Subject", "Dept", "Semester", "Credits", ""].map(h => <th key={h} className="text-left pb-2 pr-4">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {subjects.map(s => (
              <tr key={s.id}>
                <td className="py-2.5 font-medium text-gray-800">{s.name}</td>
                <td className="py-2.5 text-gray-500">{s.dept?.name || "-"}</td>
                <td className="py-2.5 text-gray-500">Sem {s.semester?.id || s.sem_id}</td>
                <td className="py-2.5 text-gray-500">{s.credits}</td>
                <td className="py-2.5 text-right">
                  <button aria-label="Delete" onClick={() => delSubject(s.id)} className="text-gray-300 hover:text-red-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <style jsx>{`
        .settings-revamp :global(.bg-white) {
          background: var(--black-card) !important;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border-color: var(--border) !important;
        }

        .settings-revamp :global(.bg-gray-50),
        .settings-revamp :global(.bg-indigo-50),
        .settings-revamp :global(.bg-amber-50),
        .settings-revamp :global(.bg-teal-50) {
          background: rgba(255, 255, 255, 0.62) !important;
        }

        .settings-revamp :global(.text-gray-900),
        .settings-revamp :global(.text-gray-800) {
          color: var(--grey-1) !important;
        }

        .settings-revamp :global(.text-gray-500),
        .settings-revamp :global(.text-gray-600),
        .settings-revamp :global(.text-gray-400) {
          color: var(--grey-3) !important;
        }

        .settings-revamp :global(.bg-indigo-600),
        .settings-revamp :global(.bg-indigo-700) {
          background: linear-gradient(130deg, var(--lime), var(--accent-blue)) !important;
        }

        .settings-revamp :global(.text-indigo-600),
        .settings-revamp :global(.text-indigo-700),
        .settings-revamp :global(.text-teal-600),
        .settings-revamp :global(.text-amber-600) {
          color: var(--lime) !important;
        }

        .settings-revamp :global(.border-gray-50),
        .settings-revamp :global(.border-gray-100),
        .settings-revamp :global(.border-gray-200),
        .settings-revamp :global(.divide-gray-50) {
          border-color: var(--border) !important;
        }

        .settings-revamp :global(input),
        .settings-revamp :global(select) {
          border-color: var(--border) !important;
          background: rgba(255, 255, 255, 0.78) !important;
        }

        .settings-revamp :global(input:focus),
        .settings-revamp :global(select:focus) {
          box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.18) !important;
          border-color: rgba(15, 118, 110, 0.45) !important;
        }
      `}</style>
    </div>
  );
}