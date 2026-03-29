"use client";

import { useState, useEffect, useRef } from "react";
import { Upload, Download, Save, FileSpreadsheet, X, CheckCircle, AlertCircle } from "lucide-react";
import { calcInternalTotal, calcOverallTotal, calcGrade } from "@/lib/calculations";
import * as XLSX from "xlsx";

type ParsedRow = {
  registerNo: string; studentName: string; subjectName: string;
  ia1: number; ia2: number; ia3: number; finalExam: number; attendance: number;
  isArrear: boolean; internal: number; overall: number; grade: string; matched: boolean;
};

const selectStyle: React.CSSProperties = {
  fontFamily: "var(--font-secondary, monospace)",
  fontSize: "0.8rem", letterSpacing: "0.05em",
  background: "var(--black-card)", border: "1px solid var(--border)",
  borderRadius: "6px", padding: "6px 12px",
  color: "var(--grey-1)", cursor: "pointer", outline: "none", textTransform: "uppercase",
};

export default function MarksPage() {
  const [sem, setSem] = useState("1");
  const [year, setYear] = useState("1");
  const [dept, setDept] = useState("CSE");
  const [students, setStudents] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/students").then(r => r.json()),
      fetch("/api/subjects").then(r => r.json()),
    ]).then(([stData, subData]) => {
      setStudents(Array.isArray(stData) ? stData : []);
      setSubjects(Array.isArray(subData) ? subData : []);
    });
  }, []);

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function parseFile(file: File) {
    setError("");
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setError("Only Excel files (.xlsx, .xls) are supported.");
      return;
    }
    setUploadedFile({ name: file.name, size: formatSize(file.size) });
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data: any[] = XLSX.utils.sheet_to_json(ws);
      const parsed: ParsedRow[] = data.map((row) => {
        const regNo = String(row["Register No"] ?? "").trim();
        const subName = String(row["Subject Name"] ?? "").trim();
        const ia1 = parseFloat(row["IA1"]) || 0;
        const ia2 = parseFloat(row["IA2"]) || 0;
        const ia3 = parseFloat(row["IA3"]) || 0;
        const finalExam = parseFloat(row["Final Exam"]) || 0;
        const attendance = parseFloat(row["Attendance %"]) || 0;
        const isArrear = String(row["Arrear (Y/N)"] ?? "").toUpperCase() === "Y";
        const internal = calcInternalTotal(ia1, ia2, ia3);
        const overall = calcOverallTotal(internal, finalExam);
        const grade = calcGrade(overall);
        const st = students.find(s => s.register_no?.toLowerCase() === regNo.toLowerCase());
        return { registerNo: regNo, studentName: st?.name ?? regNo, subjectName: subName, ia1, ia2, ia3, finalExam, attendance, isArrear, internal, overall, grade, matched: !!st };
      });
      setRows(parsed);
      setSaved(false);
    };
    reader.readAsBinaryString(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  }

  function clearFile() { setRows([]); setUploadedFile(null); setSaved(false); setError(""); }

  async function handleSave() {
    if (!rows.length) return;
    setSaving(true);
    const payload = rows.filter(r => r.matched).map(r => {
      const st = students.find(s => s.register_no?.toLowerCase() === r.registerNo.toLowerCase());
      const sub = subjects.find(s => s.name === r.subjectName);
      return { studentId: st?.id, subjectId: sub?.id, semId: parseInt(sem), ia1: r.ia1, ia2: r.ia2, ia3: r.ia3, finalExam: r.finalExam, attendance: r.attendance, isArrear: r.isArrear, internalTotal: r.internal, overallTotal: r.overall, grade: r.grade };
    }).filter(r => r.studentId && r.subjectId);
    await fetch("/api/marks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => {});
    setSaving(false); setSaved(true);
  }

  function downloadTemplate() {
    const filteredStudents = students.filter(s => s.dept?.name === dept && s.year?.id === parseInt(year));
    const filteredSubjects = subjects.filter(s => s.sem_id === parseInt(sem));
    const wsData: any[][] = [["Register No", "Student Name", "Subject Name", "IA1", "IA2", "IA3", "Final Exam", "Attendance %", "Arrear (Y/N)"]];
    if (filteredStudents.length && filteredSubjects.length) {
      filteredStudents.forEach(st =>
        filteredSubjects.forEach(sub =>
          wsData.push([st.register_no, st.name, sub.name, "", "", "", "", "", "N"])
        )
      );
    } else if (filteredStudents.length) {
      filteredStudents.forEach(st =>
        wsData.push([st.register_no, st.name, "", "", "", "", "", "", "N"])
      );
    } else {
      wsData.push([`${dept}001`, "Student Name", "Subject Name", "", "", "", "", "", "N"]);
    }
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws["!cols"] = [{ wch: 14 }, { wch: 22 }, { wch: 24 }, { wch: 6 }, { wch: 6 }, { wch: 6 }, { wch: 12 }, { wch: 14 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Marks");
    XLSX.writeFile(wb, `Marks_${dept}_Y${year}_S${sem}.xlsx`);
  }

  const matched = rows.filter(r => r.matched).length;
  const unmatched = rows.filter(r => !r.matched).length;
  const bySubject: Record<string, ParsedRow[]> = {};
  rows.forEach(r => { if (!bySubject[r.subjectName]) bySubject[r.subjectName] = []; bySubject[r.subjectName].push(r); });

  const gradeColor = (g: string) => {
    if (g === "O") return "#22c55e";
    if (g === "A+" || g === "A") return "#49c5b6";
    if (g === "B+" || g === "B") return "#f59e0b";
    return "#f87171";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", animation: "fadeInUp 0.35s ease both" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "4px" }}>
            <span style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--lime)", letterSpacing: "0.08em", fontWeight: 700 }}>{"//"}</span>
            <h1 style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "1.15rem", fontWeight: 700, color: "var(--white)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Marks Entry</h1>
          </div>
          <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.77rem", color: "var(--grey-3)", letterSpacing: "0.05em" }}>Import marks via Excel sheet — no manual entry required.</p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <label style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Dept</label>
            <select aria-label="Department" title="Department" value={dept} onChange={e => setDept(e.target.value)} style={selectStyle}>
              {["CSE","IT"].map(d => <option key={d} value={d} style={{ background: "#ffffff" }}>{d}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <label style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Year</label>
            <select aria-label="Year" title="Year" value={year} onChange={e => setYear(e.target.value)} style={selectStyle}>
              {["1","2","3","4"].map(y => <option key={y} value={y} style={{ background: "#ffffff" }}>Year {y}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <label style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Sem</label>
            <select aria-label="Semester" title="Semester" value={sem} onChange={e => setSem(e.target.value)} style={selectStyle}>
              {["1","2","3","4","5","6","7","8"].map(n => <option key={n} value={n} style={{ background: "#ffffff" }}>Sem {n}</option>)}
            </select>
          </div>
          <button onClick={downloadTemplate} style={{ display: "flex", alignItems: "center", gap: "7px", background: "var(--black-card)", border: "1px solid var(--border)", color: "var(--grey-2)", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", fontWeight: 600, letterSpacing: "0.05em", padding: "7px 14px", borderRadius: "8px", cursor: "pointer", textTransform: "uppercase" }}>
            <Download size={14} /> Template
          </button>
          {rows.length > 0 && (
            <button onClick={handleSave} disabled={saving} style={{ display: "flex", alignItems: "center", gap: "7px", background: "var(--lime)", border: "none", color: "#000", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.05em", padding: "7px 16px", borderRadius: "8px", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.6 : 1, textTransform: "uppercase" }}>
              <Save size={14} /> {saving ? "Saving…" : "Save All"}
            </button>
          )}
        </div>
      </div>

      {/* Status messages */}
      {saved && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", borderRadius: "10px", padding: "10px 16px", color: "#22c55e", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.82rem", fontWeight: 600 }}>
          <CheckCircle size={15} /> Marks saved — {matched} records imported.
        </div>
      )}
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: "10px", padding: "10px 16px", color: "#f87171", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.82rem", fontWeight: 600 }}>
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Upload Zone */}
      {!uploadedFile ? (
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{ border: `2px dashed ${dragging ? "var(--lime)" : "var(--border)"}`, borderRadius: "16px", background: dragging ? "rgba(73,197,182,0.04)" : "var(--black-card)", padding: "52px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: "14px", cursor: "pointer", transition: "all 0.2s ease" }}>
          <div style={{ width: 56, height: 56, borderRadius: "14px", background: "rgba(73,197,182,0.1)", border: "1px solid rgba(73,197,182,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FileSpreadsheet size={28} style={{ color: "var(--lime)" }} />
          </div>
          <div style={{ textAlign: "center" }}>
            <p style={{ color: "var(--grey-1)", fontWeight: 600, fontSize: "0.95rem", marginBottom: "6px" }}>
              <span style={{ color: "var(--lime)" }}>Click here</span> to upload your file or drag &amp; drop
            </p>
            <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", color: "var(--grey-3)", letterSpacing: "0.04em" }}>
              Supported Format: .XLSX, .XLS only
            </p>
          </div>
          <input aria-label="Upload marks file" title="Upload marks file" ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} style={{ display: "none" }} />
        </div>
      ) : (
        <div style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "14px", padding: "16px 20px", display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={{ width: 44, height: 44, borderRadius: "10px", background: "rgba(73,197,182,0.1)", border: "1px solid rgba(73,197,182,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <FileSpreadsheet size={22} style={{ color: "var(--lime)" }} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "var(--font-secondary, monospace)", fontWeight: 700, color: "var(--grey-1)", fontSize: "0.88rem" }}>{uploadedFile.name}</p>
            <p style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", color: "var(--grey-3)", marginTop: "2px" }}>
              {uploadedFile.size} &nbsp;·&nbsp; {rows.length} rows &nbsp;·&nbsp;
              <span style={{ color: "#22c55e" }}>{matched} matched</span>
              {unmatched > 0 && <span style={{ color: "#f87171" }}> · {unmatched} unmatched</span>}
            </p>
          </div>
          <button title="Replace uploaded file" aria-label="Replace uploaded file" onClick={() => fileInputRef.current?.click()} style={{ fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", color: "var(--lime)", background: "none", border: "1px solid rgba(73,197,182,0.3)", borderRadius: "6px", padding: "5px 10px", cursor: "pointer", letterSpacing: "0.05em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "5px" }}>
            <Upload size={12} /> Replace
          </button>
          <button title="Remove uploaded file" aria-label="Remove uploaded file" onClick={clearFile} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--grey-3)", padding: "4px", display: "flex" }}>
            <X size={18} />
          </button>
          <input aria-label="Upload marks file" title="Upload marks file" ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} style={{ display: "none" }} />
        </div>
      )}

      {/* Preview Tables grouped by Subject */}
      {Object.entries(bySubject).map(([subName, subRows]) => (
        <div key={subName} style={{ background: "var(--black-card)", border: "1px solid var(--border)", borderRadius: "14px", overflow: "hidden" }}>
          <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: "var(--font-secondary, monospace)", fontWeight: 700, color: "var(--lime)", fontSize: "0.75rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>Subject</span>
            <span style={{ fontWeight: 700, color: "var(--grey-1)", fontSize: "0.92rem" }}>{subName}</span>
            <span style={{ marginLeft: "auto", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.72rem", color: "var(--grey-3)" }}>{subRows.length} students</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Register No", "Student Name", "IA1", "IA2", "IA3", "Final Exam", "Att.%", "Arrear", "Internal /25", "Overall /100", "Grade"].map(h => (
                    <th key={h} style={{ padding: "9px 14px", textAlign: "left", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.7rem", color: "var(--grey-3)", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 400 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subRows.map((r, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border)", background: !r.matched ? "rgba(248,113,113,0.04)" : "transparent" }}>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.78rem", color: "var(--grey-3)" }}>
                      {!r.matched && <span title="Student not found" style={{ color: "#f87171", marginRight: 4 }}>⚠</span>}
                      {r.registerNo}
                    </td>
                    <td style={{ padding: "10px 14px", fontWeight: 600, color: "var(--grey-1)" }}>{r.studentName}</td>
                    {[r.ia1, r.ia2, r.ia3, r.finalExam, r.attendance].map((v, vi) => (
                      <td key={vi} style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", color: "var(--grey-2)" }}>{v}</td>
                    ))}
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{ background: r.isArrear ? "rgba(248,113,113,0.1)" : "rgba(73,197,182,0.08)", color: r.isArrear ? "#f87171" : "var(--lime)", border: `1px solid ${r.isArrear ? "rgba(248,113,113,0.2)" : "rgba(73,197,182,0.2)"}`, padding: "2px 7px", borderRadius: "4px", fontWeight: 700, fontSize: "0.72rem", fontFamily: "var(--font-secondary, monospace)", letterSpacing: "0.06em" }}>
                        {r.isArrear ? "ARREAR" : "CLEAR"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 700, color: "var(--white)" }}>{r.internal}</td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 700, color: "var(--white)" }}>{r.overall}</td>
                    <td style={{ padding: "10px 14px", fontFamily: "var(--font-secondary, monospace)", fontWeight: 800, fontSize: "0.95rem", color: gradeColor(r.grade) }}>{r.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Empty state */}
      {!uploadedFile && (
        <div style={{ textAlign: "center", padding: "8px 0", fontFamily: "var(--font-secondary, monospace)", fontSize: "0.75rem", color: "var(--grey-3)", letterSpacing: "0.06em" }}>
          Upload an Excel file to preview and import marks.
        </div>
      )}
    </div>
  );
}
