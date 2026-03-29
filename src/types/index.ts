// Shared TypeScript types for the application

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type ActivityType = "HACKATHON" | "WORKSHOP" | "CLUB";
export type ParticipantRole = "PARTICIPANT" | "WINNER" | "RUNNER";

export interface DepartmentSummary {
  id: number;
  name: string;
  totalStudents: number;
  avgCgpa: number;
  atRisk: number;
  passPercent: number;
}

export interface StudentSummary {
  id: number;
  name: string;
  registerNo: string;
  dept: string;
  year: number;
  className: string;
  latestCgpa: number;
  riskLevel: RiskLevel | null;
  ssi: number;
}

export interface SemesterPerf {
  semId: number;
  semName: string;
  sgpa: number;
  cgpa: number;
}

export interface SubjectMark {
  subject: string;
  ia1: number;
  ia2: number;
  ia3: number;
  finalExam: number;
  overallTotal: number;
  grade: string;
}
