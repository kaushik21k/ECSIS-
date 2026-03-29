"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Users, Mail, BookOpen, ShieldCheck, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

export default function StaffPage() {
  const { user: authUser } = useAuth();
  const router = useRouter();

  const [classes, setClasses] = useState<any[]>([]);
  const [depts, setDepts]     = useState<any[]>([]);
  const [users, setUsers]     = useState<any[]>([]);
  const [loaded, setLoaded]   = useState(false);

  // Form state
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [classId, setClassId] = useState(0);
  const [deptId, setDeptId]   = useState(0);
  const [role, setRole]       = useState<"staff" | "hod">("staff");
  const [busy, setBusy]       = useState(false);
  const [err, setErr]         = useState("");
  const [ok, setOk]           = useState("");

  // Redirect non-admins
  useEffect(() => {
    if (authUser && authUser.role !== "admin") router.replace("/faculty");
  }, [authUser, router]);

  useEffect(() => {
    Promise.all([
      fetch("/api/departments").then(r => r.json()).catch(() => []),
      fetch("/api/classes").then(r => r.json()).catch(() => []),
      fetch("/api/users").then(r => r.json()).catch(() => []),
    ]).then(([d, c, u]) => {
      setDepts(Array.isArray(d) ? d : []);
      setClasses(Array.isArray(c) ? c : []);
      
      const parsedUsers = Array.isArray(u) ? u.filter((x: any) => x.role !== "admin") : [];
      setUsers(parsedUsers);

      if (Array.isArray(d) && d.length > 0) setDeptId(d[0].id);
      if (Array.isArray(c) && c.length > 0) setClassId(c[0].id);

      // Load slow email requests in the background so the UI doesn't freeze
      if (parsedUsers.length > 0) {
        fetch("/api/users/emails")
          .then(r => r.json())
          .then(emails => {
            setUsers(prev => prev.map(p => ({ ...p, email: emails[p.id] || p.email })));
          })
          .catch(console.error);
      }
    }).catch(console.error).finally(() => {
      setLoaded(true);
    });
  }, []);

  // When dept changes, reset classId to first class of that dept
  useEffect(() => {
    const filtered = classes.filter(c => c.dept_id === deptId);
    if (filtered.length > 0) setClassId(filtered[0].id);
    else setClassId(0);
  }, [deptId, classes]);

  async function addStaff() {
    if (!name.trim() || !email.trim()) { setErr("Name and email are required"); return; }
    if (role === "staff" && !classId)  { setErr("Please select a class"); return; }
    setBusy(true); setErr(""); setOk("");
    try {
      // Generate a random temp password — staff will use Google OAuth to login
      const tempPw = "TempPass@" + Math.random().toString(36).slice(2, 10);
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: tempPw,
          role,
          deptId: deptId || null,
          classId: role === "staff" ? (classId || null) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user");
      setUsers(p => [...p, data]);
      setName(""); setEmail("");
      setOk(`✓ ${data.name} added! They can now sign in with Google using ${email.trim().toLowerCase()}`);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeUser(userId: string) {
    await fetch("/api/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setUsers(p => p.filter(x => x.id !== userId));
  }

  const filteredClasses = classes.filter(c => c.dept_id === deptId);
  const staffList  = users.filter(u => u.role === "staff");
  const hodList    = users.filter(u => u.role === "hod");

  if (!loaded) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "300px", gap: "10px", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.85rem" }}>
      <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> Loading...
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", animation: "fadeInUp 0.35s ease both" }}>

      {/* ── Header ── */}
      <div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "4px" }}>
          <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//"}</span>
          <h1 style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "1.15rem", fontWeight: 700, color: "var(--white)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Staff Management</h1>
        </div>
        <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--grey-3)", letterSpacing: "0.05em" }}>
          Add staff & HoD accounts. Staff log in via Google using the email registered here.
        </p>
      </div>

      {/* ── Add Staff Form ── */}
      <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", padding: "24px", boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}>
        <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700, textTransform: "uppercase", marginBottom: "16px" }}>
          {"// Add New Member"}
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
          {/* Name */}
          <div>
            <label style={labelStyle}>Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Dr. Priya Sharma"
              style={inputStyle} />
          </div>
          {/* Gmail */}
          <div>
            <label style={labelStyle}>Gmail Address</label>
            <div style={{ position: "relative" }}>
              <Mail size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--grey-4)" }} />
              <input value={email} onChange={e => setEmail(e.target.value)} placeholder="staff@gmail.com" type="email"
                style={{ ...inputStyle, paddingLeft: "32px" }} />
            </div>
          </div>
          {/* Role */}
          <div>
            <label style={labelStyle}>Role</label>
            <select aria-label="Role" title="Role" value={role} onChange={e => setRole(e.target.value as any)} style={selectStyle}>
              <option value="staff">Staff</option>
              <option value="hod">HoD (Head of Dept)</option>
            </select>
          </div>
          {/* Department */}
          <div>
            <label style={labelStyle}>Department</label>
            <select aria-label="Department" title="Department" value={deptId} onChange={e => setDeptId(Number(e.target.value))} style={selectStyle}>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          {/* Class — only for staff */}
          {role === "staff" && (
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>Assign Class</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "6px" }}>
                {filteredClasses.length === 0 && (
                  <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", color: "var(--grey-4)" }}>No classes in this department</span>
                )}
                {filteredClasses.map(c => (
                  <button key={c.id} onClick={() => setClassId(c.id)} style={{
                    fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", fontWeight: 700,
                    padding: "5px 12px", borderRadius: "6px", border: "1px solid",
                    cursor: "pointer", transition: "all 0.15s",
                    background: classId === c.id ? "var(--lime)" : "transparent",
                    color: classId === c.id ? "#000" : "var(--grey-2)",
                    borderColor: classId === c.id ? "var(--lime)" : "var(--border)",
                  }}>
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {err && <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", color: "#f87171", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "6px", padding: "8px 12px", marginBottom: "12px" }}>{err}</p>}
        {ok  && <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", color: "var(--lime)", background: "rgba(73,197,182,0.08)", border: "1px solid rgba(73,197,182,0.2)", borderRadius: "6px", padding: "8px 12px", marginBottom: "12px" }}>{ok}</p>}

        <button onClick={addStaff} disabled={busy} style={{
          display: "flex", alignItems: "center", gap: "8px",
          fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase",
          padding: "9px 20px", background: busy ? "var(--grey-4)" : "var(--lime)", color: "#000",
          border: "none", borderRadius: "8px", cursor: busy ? "not-allowed" : "pointer", transition: "opacity 0.2s",
        }}>
          {busy ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Plus size={14} />}
          {busy ? "Creating..." : "Add Member"}
        </button>
      </div>

      {/* ── Staff List ── */}
      <UserTable title="// Staff Members" icon={<Users size={14} />} list={staffList} authId={authUser?.id} onDelete={removeUser} showClass />

      {/* ── HoD List ── */}
      <UserTable title="// Head of Departments" icon={<ShieldCheck size={14} />} list={hodList} authId={authUser?.id} onDelete={removeUser} showClass={false} />

      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes fadeInUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
}

function UserTable({ title, icon, list, authId, onDelete, showClass }: {
  title: string; icon: React.ReactNode; list: any[]; authId?: string; onDelete: (id: string) => void; showClass: boolean;
}) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
        <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{title}</span>
        <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-4)", background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "20px", padding: "1px 8px" }}>{list.length}</span>
      </div>
      <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "16px", overflow: "hidden" }}>
        {list.length === 0 ? (
          <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", color: "var(--grey-4)", textAlign: "center", padding: "32px" }}>
            No members added yet
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ background: "var(--black-soft)", borderBottom: "1px solid var(--border)" }}>
                {["Name", "Gmail", showClass ? "Class" : "Dept", ""].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "10px 16px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map(u => (
                <tr key={u.id} style={{ borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(0,0,0,0.02)"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                  <td style={{ padding: "12px 16px", fontWeight: 600, color: "var(--grey-1)" }}>{u.name}</td>
                  <td style={{ padding: "12px 16px", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <Mail size={12} style={{ color: "var(--grey-4)" }} /> {u.email || "—"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{ background: "rgba(73,197,182,0.08)", color: "var(--lime)", border: "1px solid rgba(73,197,182,0.2)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.72rem", fontWeight: 700, padding: "2px 8px", borderRadius: "4px", letterSpacing: "0.06em" }}>
                      {showClass ? (u.class?.name || "—") : (u.dept?.name || "—")}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    {u.id !== authId && (
                      <button aria-label={`Remove ${u.name}`} title={`Remove ${u.name}`} onClick={() => onDelete(u.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--grey-4)", padding: "4px", borderRadius: "4px", transition: "color 0.15s" }}
                        onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = "#f87171"}
                        onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = "var(--grey-4)"}>
                        <Trash2 size={15} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)",
  letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: "6px",
};

const inputStyle: React.CSSProperties = {
  width: "100%", background: "var(--black-soft)", border: "1px solid var(--border)",
  borderRadius: "8px", padding: "9px 12px", fontSize: "0.88rem", color: "var(--grey-1)",
  outline: "none", boxSizing: "border-box", fontFamily: "inherit",
};

const selectStyle: React.CSSProperties = {
  width: "100%", background: "var(--black-soft)", border: "1px solid var(--border)",
  borderRadius: "8px", padding: "9px 12px", fontSize: "0.88rem", color: "var(--grey-1)",
  outline: "none", cursor: "pointer", fontFamily: "inherit",
};
