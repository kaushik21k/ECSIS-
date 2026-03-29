import { NextRequest, NextResponse } from "next/server";
import { sb, raise } from "@/lib/supabase";
import { calcSGPA, calcCGPA } from "@/lib/calculations";

// POST /api/marks/cgpa  { studentId, semId }
export async function POST(req: NextRequest) {
  const { studentId, semId } = await req.json();

  // Fetch all marks for this student in this semester (with subject credits)
  const { data: marks, error: marksErr } = await sb()
    .from("marks")
    .select("overall_total, subject:subjects(credits)")
    .eq("student_id", studentId)
    .eq("sem_id", semId);
  raise(marksErr, "cgpa/marks");

  const sgpa = calcSGPA(
    (marks ?? []).map((m: any) => {
      const credits = Array.isArray(m.subject) ? m.subject[0]?.credits : m.subject?.credits;
      return {
        overallTotal: m.overall_total,
        credits: credits ?? 3,
      };
    })
  );

  // Fetch previous semester CGPA records
  const { data: prevRecords, error: prevErr } = await sb()
    .from("cgpa_records")
    .select("sgpa")
    .eq("student_id", studentId)
    .lt("sem_id", semId)
    .order("sem_id");
  raise(prevErr, "cgpa/prev");

  const allSgpas = [...(prevRecords ?? []).map((r: { sgpa: number }) => r.sgpa), sgpa];
  const cumulativeCgpa = calcCGPA(allSgpas);

  const { data, error } = await sb()
    .from("cgpa_records")
    .upsert(
      { student_id: studentId, sem_id: semId, sgpa, cumulative_cgpa: cumulativeCgpa },
      { onConflict: "student_id,sem_id" }
    )
    .select()
    .single();
  raise(error, "cgpa/upsert");

  return NextResponse.json(data);
}
