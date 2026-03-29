"use client";

import { useState, useEffect, useRef } from "react";
import RiskBadge from "@/components/RiskBadge";
import Link from "next/link";
import { Search, Plus, Filter, Loader2, Upload, Download } from "lucide-react";
import * as XLSX from "xlsx";
import { useAuth } from "@/lib/auth-context";

const ssiColor = (ssi: number) =>
  ssi >= 75 ? "#49c5b6" : ssi >= 55 ? "#fbbf24" : "#f87171";

export default function StudentsPage() {
  const { user: authUser } = useAuth();
  const isStaff    = authUser?.role === "staff";
  const authRole   = authUser?.role    ?? null;
  const authClassId = authUser?.classId ?? null;

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [riskFilter, setRiskFilter] = useState("All");
  const [departments, setDepartments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const url = authRole === "staff" && authClassId
      ? `/api/students?classId=${authClassId}`
      : "/api/students";
    fetch(url)
      .then((res) => res.json())
      .then((data) => { setStudents(data); setLoading(false); });
    fetch("/api/departments").then(r => r.json()).then(setDepartments);
  }, [authRole, authClassId]);


  const filtered = students.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.register_no.toLowerCase().includes(search.toLowerCase());
    const matchDept = deptFilter === "All" || s.dept?.name === deptFilter;
    const matchYear = yearFilter === "All" || s.year?.id === parseInt(yearFilter);
    const risk = s.predictions?.[0]?.risk_level ?? "LOW";
    const matchRisk = riskFilter === "All" || risk === riskFilter;
    return matchSearch && matchDept && matchYear && matchRisk;
  });

  const selectStyle: React.CSSProperties = {
    fontFamily: "var(--font-secondary, monospace)",
    fontSize: "0.8rem",
    letterSpacing: "0.05em",
    background: "var(--black-card)",
    border: "1px solid var(--border)",
    borderRadius: "4px",
    padding: "6px 10px",
    color: "var(--grey-1)",
    cursor: "pointer",
    outline: "none",
    textTransform: "uppercase",
  };

  const downloadTemplate = () => {
    const wsData = [
      ["Register No", "Name", "Email", "Phone"]
    ];
    wsData.push(["24CS0416", "John Doe", "johndoe@college.edu", "9876543210"]);
    wsData.push(["21ECE031", "Jane Doe", "janedoe@college.edu", "9876543211"]);
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students Template");
    XLSX.writeFile(wb, "Students_Template.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(ws);

      const payload = data.map((row: any) => {
        const regNo = String(row["Register No"]).toUpperCase();
        const match = regNo.match(/^(\d{2})([A-Z]+)/);

        let admissionYear = new Date().getFullYear();
        let deptId = 1; // Default to 1 if unknown

        if (match) {
          admissionYear = 2000 + parseInt(match[1]);
          const dCode = match[2];

          let dName = dCode;
          if (dCode === "CS" || dCode === "CSE") dName = "CSE";
          else if (dCode === "ECE" || dCode === "EC") dName = "ECE";
          else if (dCode === "ME" || dCode === "MECH") dName = "MECH";
          else if (dCode === "CE") dName = "CIVIL";
          else if (dCode === "IT") dName = "IT";

          const foundDept = departments.find(d => d.name === dName);
          if (foundDept) deptId = foundDept.id;
        }

        // Educated guess for Year ID based on admission year
        const currentYear = new Date().getFullYear();
        let yId = currentYear - admissionYear;
        // if they joined this year, technically year 1 (or 0 but we map to 1-4)
        if (yId < 1) yId = 1;
        if (yId > 4) yId = 4;

        return {
          name: row["Name"] || regNo,
          registerNo: regNo,
          deptId: deptId,
          yearId: yId,
          classId: null,
          admissionYear: admissionYear,
          email: row["Email"] || `${regNo.toLowerCase()}@college.edu`,
          phone: row["Phone"] || null
        };
      });

      try {
        await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const res = await fetch("/api/students");
        setStudents(await res.json());
      } finally {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", animation: "fadeInUp 0.35s ease both" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "4px" }}>
            <h1 style={{
              fontFamily: "var(--font-secondary, monospace)",
              fontSize: "1.15rem",
              fontWeight: 700,
              color: "var(--white)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}>Students</h1>
          </div>
          <p style={{
            fontFamily: "var(--font-secondary, monospace)",
            fontSize: "0.77rem",
            color: "var(--grey-3)",
            letterSpacing: "0.05em",
          }}>{filtered.length} of {students.length} students</p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <Link href="/students/new" style={{
            display: "flex", alignItems: "center", gap: "6px",
            fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem", fontWeight: 700,
            letterSpacing: "0.06em", textTransform: "uppercase", padding: "7px 14px",
            background: "var(--lime)", color: "#000", borderRadius: "4px",
            textDecoration: "none", transition: "opacity 0.2s",
          }}>
            <Plus size={14} /> Add Student
          </Link>
        </div>
      </div>

      {/* ── Filters ── */}
      <div style={{
        background: "var(--black-card)",
        border: "1px solid var(--border)",
        borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
        padding: "14px 16px",
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        alignItems: "center",
      }}>
        {/* Search */}
        <div style={{ position: "relative", flex: "1", minWidth: "200px" }}>
          <Search size={14} style={{
            position: "absolute",
            left: "10px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--grey-3)",
          }} />
          <input
            type="text"
            placeholder="Search name or register no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              paddingLeft: "32px",
              paddingRight: "12px",
              paddingTop: "7px",
              paddingBottom: "7px",
              fontFamily: "var(--font-secondary, monospace)",
              fontSize: "0.8rem",
              background: "var(--black)",
              border: "1px solid var(--border)",
              borderRadius: "4px",
              color: "var(--grey-1)",
              outline: "none",
              letterSpacing: "0.04em",
            }}
          />
        </div>

        <Filter size={12} style={{ color: "var(--grey-3)" }} />

        {/* Dept/Year filters hidden for staff — they see only their class */}
        {!isStaff && ([
          { label: "Dept", opts: ["All", "CSE", "IT"], val: deptFilter, set: setDeptFilter },
          { label: "Year", opts: ["All", "1", "2", "3", "4"], val: yearFilter, set: setYearFilter },
        ].map(({ label, opts, val, set }) => (
          <select key={label} aria-label={label} title={label} value={val}
            onChange={(e) => set(e.target.value)} style={selectStyle}>
            {opts.map((o) => <option key={o} value={o} style={{ background: "#ffffff" }}>{label}: {o}</option>)}
          </select>
        )))}
        {/* Risk filter always visible */}
        <select aria-label="Risk" title="Risk" value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)} style={selectStyle}>
          {["All", "LOW", "MEDIUM", "HIGH"].map((o) => (
            <option key={o} value={o} style={{ background: "#ffffff" }}>Risk: {o}</option>
          ))}
        </select>
      </div>

      {/* ── Table ── */}
      <div style={{
        background: "var(--black-card)",
        border: "1px solid var(--border)",
        borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
        overflow: "hidden",
      }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.95rem" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["#", "Name", "Register No.", "Dept", "Year / Class", "CGPA", "SSI", "Risk", ""].map((h) => (
                <th key={h} style={{
                  textAlign: "left",
                  padding: "10px 14px",
                  fontFamily: "var(--font-secondary, monospace)",
                  fontSize: "0.73rem",
                  color: "var(--grey-3)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  fontWeight: 400,
                  background: "var(--black-soft)",
                  whiteSpace: "nowrap",
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((s, i) => (
              <tr key={s.id}
                style={{ borderBottom: "1px solid var(--border)", transition: "background 0.15s", cursor: "default" }}
                onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "rgba(0,0,0,0.02)"}
                onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = "transparent"}>
                <td style={{ padding: "11px 14px", color: "var(--grey-3)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.8rem" }}>{i + 1}</td>
                <td style={{ padding: "11px 14px", fontWeight: 600, color: "var(--grey-1)" }}>{s.name}</td>
                <td style={{
                  padding: "11px 14px",
                  fontFamily: "var(--font-primary, sans-serif)",
                  fontSize: "0.8rem",
                  color: "var(--grey-3)",
                  fontVariantNumeric: "tabular-nums",
                  fontFeatureSettings: '"tnum", "lnum"',
                  lineHeight: 1.2,
                }}>{s.register_no}</td>
                <td style={{ padding: "11px 14px" }}>
                  <span style={{
                    background: "rgba(73,197,182,0.08)",
                    color: "var(--lime)",
                    border: "1px solid rgba(73,197,182,0.2)",
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: "4px",
                    letterSpacing: "0.06em",
                  }}>{s.dept?.name ?? "-"}</span>
                </td>
                <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.83rem", color: "var(--grey-1)" }}>Y{s.year?.id} · {s.class?.name}</td>
                <td style={{
                  padding: "11px 14px",
                  fontFamily: "var(--font-primary, sans-serif)",
                  fontWeight: 700,
                  color: "var(--white)",
                  fontVariantNumeric: "tabular-nums",
                  fontFeatureSettings: '"tnum", "lnum"',
                  lineHeight: 1.2,
                }}>{s.cgpaRecords?.[0]?.sgpa ?? "N/A"}</td>
                <td style={{ padding: "11px 14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 700, color: ssiColor(70) }}>N/A</td>
                <td style={{ padding: "11px 14px" }}><RiskBadge level={s.predictions?.[0]?.risk_level ?? "LOW"} /></td>
                <td style={{ padding: "11px 14px" }}>
                  <Link href={`/students/${s.id}`} style={{
                    fontFamily: "var(--font-secondary, monospace)",
                    fontSize: "0.77rem",
                    fontWeight: 700,
                    color: "var(--lime)",
                    textDecoration: "none",
                    letterSpacing: "0.05em",
                  }}>View →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div style={{
            textAlign: "center",
            padding: "40px",
            fontFamily: "var(--font-secondary, monospace)",
            fontSize: "0.85rem",
            color: "var(--grey-3)",
            letterSpacing: "0.06em",
          }}>No students match the filters.</div>
        )}
      </div>
    </div>
  );
}
