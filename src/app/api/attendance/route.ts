import { NextRequest, NextResponse } from "next/server";
import { sb } from "@/lib/supabase";

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const deptId = searchParams.get("deptId");
    const semId = searchParams.get("semId");

    let query = sb()
        .from("attendance")
        .select(`
      *,
      student:students(id, name, register_no, dept_id, year_id,
        dept:departments(id, name),
        year:years(id, name)
      ),
      semester:semesters(id, name, year_id)
    `)
        .order("sem_id", { ascending: true });

    if (studentId) query = query.eq("student_id", parseInt(studentId));
    if (deptId) query = query.eq("student.dept_id", parseInt(deptId));
    if (semId) query = query.eq("sem_id", parseInt(semId));

    try {
        const { data, error } = await query;
        if (error) throw error;
        return NextResponse.json(data);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Aggregate attendance stats by department
export async function POST(req: NextRequest) {
    const body = await req.json();
    const action = body.action;

    if (action === "dept_comparison") {
        const { data, error } = await sb()
            .from("attendance")
            .select(`
        sem_id,
        percentage,
        student:students!inner(dept_id, dept:departments!inner(id, name))
      `);

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        // Group by dept & semester
        const grouped: Record<string, Record<number, { total: number; count: number }>> = {};

        (data || []).forEach((row: any) => {
            const deptName = row.student?.dept?.name;
            const semId = row.sem_id;
            const pct = row.percentage;

            if (!deptName || pct == null) return;

            if (!grouped[deptName]) grouped[deptName] = {};
            if (!grouped[deptName][semId]) grouped[deptName][semId] = { total: 0, count: 0 };
            grouped[deptName][semId].total += pct;
            grouped[deptName][semId].count++;
        });

        // Sem -> Year mapping:  Sem1,2 = Year1 | Sem3,4 = Year2 | Sem5,6 = Year3 | Sem7,8 = Year4
        const yearSems: Record<number, number[]> = { 1: [1, 2], 2: [3, 4], 3: [5, 6], 4: [7, 8] };

        // Semester-level chart data
        const chartData = [1, 2, 3, 4, 5, 6, 7, 8].map(s => {
            const point: any = { sem: `Sem ${s}` };
            Object.keys(grouped).forEach(dept => {
                if (grouped[dept][s]) {
                    point[dept] = parseFloat((grouped[dept][s].total / grouped[dept][s].count).toFixed(1));
                }
            });
            return point;
        }).filter(d => Object.keys(d).length > 1);

        // Year-level chart data: average of the 2 sems in that year
        const yearChartData = [1, 2, 3, 4].map(year => {
            const semsInYear = yearSems[year];
            const point: any = { sem: `Year ${year}` };
            Object.keys(grouped).forEach(dept => {
                let total = 0, count = 0;
                semsInYear.forEach(s => {
                    if (grouped[dept][s]) {
                        total += grouped[dept][s].total;
                        count += grouped[dept][s].count;
                    }
                });
                if (count > 0) point[dept] = parseFloat((total / count).toFixed(1));
            });
            return point;
        }).filter(d => Object.keys(d).length > 1);

        // Overall dept averages
        const deptAverages = Object.keys(grouped).map(dept => {
            let totalPct = 0, totalCount = 0;
            Object.values(grouped[dept]).forEach(v => {
                totalPct += v.total;
                totalCount += v.count;
            });
            return {
                dept,
                avgAttendance: parseFloat((totalPct / totalCount).toFixed(1)),
                totalRecords: totalCount,
            };
        });

        return NextResponse.json({ chartData, yearChartData, deptAverages });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
