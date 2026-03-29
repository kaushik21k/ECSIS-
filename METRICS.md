# 📊 Student Intelligence System — Metrics Reference

> **Project:** Engineering College Student Intelligence System  
> **Stack:** Next.js 14, TypeScript, Supabase (PostgreSQL)  
> **Last Updated:** 2026-03-05

---

## Table of Contents

1. [Academic Metrics](#1-academic-metrics)
2. [ML Prediction Model](#2-ml-prediction-model)
3. [Risk Assessment Model](#3-risk-assessment-model)
4. [Soft Skills Metrics](#4-soft-skills-metrics)
5. [Student Success Index (SSI)](#5-student-success-index-ssi)
6. [Placement Readiness Score](#6-placement-readiness-score)
7. [Grade System](#7-grade-system)
8. [Database Metric Columns](#8-database-metric-columns)
9. [API Endpoints for Metrics](#9-api-endpoints-for-metrics)

---

## 1. Academic Metrics

### 1.1 Internal Assessment (IA) Total

Each student has three Internal Assessments (IA1, IA2, IA3), each scored out of **30 marks**.

| Component | Input | Scaled To |
|-----------|-------|-----------|
| Best 2 of IA1, IA2 | `/30` each | `15` marks |
| IA3 (Model Exam)   | `/30`       | `10` marks |
| **Internal Total** |             | **25 marks** |

**Formula:**
```
best2 = max(IA1, IA2) + second_max(IA1, IA2)
internalFromIA    = (best2 / 60) * 15
internalFromModel = (IA3 / 30)   * 10
InternalTotal     = internalFromIA + internalFromModel        [max = 25]
```
> **Source:** `src/lib/calculations.ts` → `calcInternalTotal()`

---

### 1.2 Overall Total

Combines Internal Assessment and the Final Exam (out of 100) into a single score out of **100**.

**Formula:**
```
OverallTotal = InternalTotal + (FinalExam / 100) * 75          [max = 100]
```
> **Source:** `src/lib/calculations.ts` → `calcOverallTotal()`

---

### 1.3 SGPA (Semester Grade Point Average)

Calculated per semester across all subjects using credit-weighted grade points.

**Formula:**
```
SGPA = Σ(GradePoint_i × Credits_i) / Σ(Credits_i)
```

| Grade | Grade Point | Overall Mark Range |
|-------|------------|-------------------|
| O     | 10         | ≥ 91              |
| A+    | 9          | 81 – 90           |
| A     | 8          | 71 – 80           |
| B+    | 7          | 61 – 70           |
| B     | 6          | 50 – 60           |
| F     | 0          | < 50              |

> **Source:** `src/lib/calculations.ts` → `calcSGPA()`, `calcGrade()`, `gradeToPoint()`

---

### 1.4 CGPA (Cumulative Grade Point Average)

Simple arithmetic mean of all semester SGPAs.

**Formula:**
```
CGPA = Σ(SGPA_sem) / number_of_semesters
```

- Range: `0.00 – 10.00`
- Stored per-student per-semester in `cgpa_records` table.

> **Source:** `src/lib/calculations.ts` → `calcCGPA()`  
> **API:** `POST /api/marks/cgpa`

---

## 2. ML Prediction Model

The prediction engine is a **rule-based regression model** built in TypeScript (`src/lib/prediction.ts`). It mimics a lightweight ML model using weighted scoring without a separate training pipeline.

### 2.1 Predicted Final Exam Marks

Uses **linear extrapolation with recency weighting** from the three IA scores.

**Algorithm:**
```
norm1 = (IA1 / 30) * 100   → normalise to 0–100
norm2 = (IA2 / 30) * 100
norm3 = (IA3 / 30) * 100

weightedAvg = 0.20 * norm1 + 0.30 * norm2 + 0.50 * norm3

PredictedFinalMarks = weightedAvg * 0.95              [regression to mean]
```

| IA Weight | Rationale |
|-----------|-----------|
| IA1 → 20% | Earliest, less predictive |
| IA2 → 30% | Mid-term performance |
| IA3 → 50% | Model exam, strongest predictor |
| Multiplier 0.95 | Students tend to score slightly lower in finals |

- Output range: `0 – 100`

---

### 2.2 Predicted SGPA

Blends current IA performance with previous semester SGPA.

**Formula:**
```
performanceFactor = (norm1 * 0.2 + norm2 * 0.3 + norm3 * 0.5) / 100

PredictedSGPA = (PreviousSGPA × 0.3) + (performanceFactor × 10 × 0.7)
```

| Component          | Weight |
|--------------------|--------|
| Previous SGPA      | 30%    |
| Current IA trend   | 70%    |

- Clamped to range: `0.00 – 10.00`

---

### 2.3 Predicted CGPA (Next Semester)

Applies a small adjustment to the Predicted SGPA based on risk level.

**Formula:**
```
PredictedCGPA_nextSem = PredictedSGPA + adjustment

adjustment:
  LOW  risk  → +0.1
  MEDIUM risk →  0.0
  HIGH risk  → -0.1
```

- Clamped to range: `0.00 – 10.00`

---

## 3. Risk Assessment Model

### 3.1 Risk Score

A **composite rule-based scoring model** (0–100) that quantifies the probability of academic failure.

> Higher score = Higher risk

**Score Components:**

| Factor | Condition | Points Added |
|--------|-----------|-------------|
| **IA3 (Model Exam) Score** | norm3 < 40% | +35 |
| | 40% ≤ norm3 < 60% | +20 |
| | 60% ≤ norm3 < 75% | +8 |
| **Declining Trend** (norm3 − norm1) | trend < −20 | +20 |
| | −20 ≤ trend < −10 | +10 |
| **Previous SGPA** | SGPA < 5.5 | +25 |
| | 5.5 ≤ SGPA < 6.5 | +15 |
| | 6.5 ≤ SGPA < 7.5 | +5 |
| **Skill Score** (0–10) | skill < 4 | +10 |
| | 4 ≤ skill < 6 | +5 |
| **Average IA** | avg < 50% | +10 |

**Max possible score:** 100 (clamped)

### 3.2 Risk Level Classification

| Risk Level | Score Range | Meaning |
|------------|------------|---------|
| 🟢 LOW     | 0 – 34     | Student on track |
| 🟡 MEDIUM  | 35 – 64    | Needs monitoring |
| 🔴 HIGH    | 65 – 100   | Immediate intervention required |

> **Source:** `src/lib/prediction.ts` → `computeRiskScore()`, `generatePrediction()`

---

## 4. Soft Skills Metrics

Each student is assessed on **four soft skill dimensions**, each scored from **0 – 10**.

| Skill Dimension  | Description |
|-----------------|-------------|
| Communication   | Verbal & written communication ability |
| Teamwork        | Collaboration and cooperation |
| Leadership      | Initiative and decision-making |
| Problem Solving | Analytical and logical thinking |

### 4.1 Overall Skill Score

**Formula:**
```
OverallSkillScore = (communication + teamwork + leadership + problemSolving) / 4
```

- Range: `0.00 – 10.00`
- Stored per-student per-semester in `soft_skills` table.

> **Source:** `src/lib/calculations.ts` → `calcSoftSkillScore()`

---

## 5. Student Success Index (SSI)

A composite index combining **academic performance**, **soft skills**, and **co-curricular activities** into a single success score.

**Formula:**
```
Academic  = (CGPA / 10) * 100
Skills    = (SkillScore / 10) * 100
Activity  = min(ActivityPoints, 100)

SSI = (Academic × 0.70) + (Skills × 0.20) + (Activity × 0.10)
```

| Component       | Weight | Max Contribution |
|-----------------|--------|-----------------|
| Academic (CGPA) | 70%    | 70 points       |
| Soft Skills     | 20%    | 20 points       |
| Activities      | 10%    | 10 points       |
| **SSI Total**   | 100%   | **100 points**  |

> **Source:** `src/lib/calculations.ts` → `calcSSI()`

---

## 6. Placement Readiness Score

Extends the SSI with a **CGPA bonus** to reflect industry placement standards.

**Formula:**
```
PlacementReadiness = min(100, SSI + cgpaBonus)

cgpaBonus:
  CGPA ≥ 7.5 → +10
  CGPA ≥ 6.5 → +5
  CGPA < 6.5 →  0
```

| CGPA Range  | Bonus | Interpretation |
|-------------|-------|----------------|
| ≥ 7.5       | +10   | Industry-ready |
| 6.5 – 7.49  | +5    | Near-ready     |
| < 6.5       | 0     | Needs improvement |

- Final range: `0 – 100`

> **Source:** `src/lib/calculations.ts` → `calcPlacementReadiness()`

---

## 7. Grade System

Based on **Anna University** grading standards.

| Grade | Grade Point | Overall Mark Range | Status |
|-------|------------|-------------------|--------|
| O     | 10         | ≥ 91              | Outstanding |
| A+    | 9          | 81 – 90           | Excellent |
| A     | 8          | 71 – 80           | Very Good |
| B+    | 7          | 61 – 70           | Good |
| B     | 6          | 50 – 60           | Average |
| F     | 0          | < 50              | Fail / Arrear |

> **Source:** `src/lib/calculations.ts` → `calcGrade()`, `gradeToPoint()`

---

## 8. Database Metric Columns

### `marks` table

| Column               | Type    | Description |
|----------------------|---------|-------------|
| `ia1`                | FLOAT   | IA1 score (out of 30) |
| `ia2`                | FLOAT   | IA2 score (out of 30) |
| `ia3`                | FLOAT   | IA3/Model exam score (out of 30) |
| `final_exam`         | FLOAT   | Final exam score (out of 100) |
| `internal_total`     | FLOAT   | Best-2 IA calculation (out of 25) |
| `overall_total`      | FLOAT   | Combined total (out of 100) |
| `grade`              | TEXT    | O / A+ / A / B+ / B / F |
| `sgpa`               | FLOAT   | Subject-level SGPA contribution |
| `attendance_percentage` | FLOAT | Attendance % for the subject |
| `is_arrear`          | BOOLEAN | Whether student has failed this subject |

### `cgpa_records` table

| Column             | Type  | Description |
|--------------------|-------|-------------|
| `sgpa`             | FLOAT | Semester GPA |
| `cumulative_cgpa`  | FLOAT | CGPA up to this semester |

### `predictions` table

| Column                     | Type  | Description |
|----------------------------|-------|-------------|
| `predicted_final_marks`    | FLOAT | ML-predicted final exam score (0–100) |
| `predicted_sgpa`           | FLOAT | ML-predicted SGPA for this semester |
| `predicted_cgpa_next_sem`  | FLOAT | ML-predicted CGPA for next semester |
| `risk_score`               | FLOAT | Risk score (0–100, higher = more risk) |
| `risk_level`               | TEXT  | LOW / MEDIUM / HIGH |

### `soft_skills` table

| Column             | Type  | Description |
|--------------------|-------|-------------|
| `communication`    | FLOAT | Communication score (0–10) |
| `teamwork`         | FLOAT | Teamwork score (0–10) |
| `leadership`       | FLOAT | Leadership score (0–10) |
| `problem_solving`  | FLOAT | Problem solving score (0–10) |
| `overall_score`    | FLOAT | Average of all four (0–10) |

---

## 9. API Endpoints for Metrics

| Method | Endpoint               | Metric Computed |
|--------|------------------------|-----------------|
| `POST` | `/api/marks/cgpa`      | SGPA, CGPA — saved to `cgpa_records` |
| `GET`  | `/api/students`        | Full student profile + predictions + skills |
| `GET`  | `/api/marks`           | Raw marks per student/semester |
| `GET`  | `/api/skills`          | Soft skills per student |
| `GET`  | `/api/predictions`     | Stored prediction results |
| `GET`  | `/api/subjects`        | Subject credits (used in SGPA calc) |
| `GET`  | `/api/activities`      | Co-curricular activity points |

---

## Summary of All Metrics

| Metric                  | Range      | Source |
|-------------------------|------------|--------|
| IA Score                | 0 – 30     | Raw input |
| Internal Total          | 0 – 25     | `calcInternalTotal()` |
| Overall Total           | 0 – 100    | `calcOverallTotal()` |
| SGPA                    | 0 – 10     | `calcSGPA()` |
| CGPA                    | 0 – 10     | `calcCGPA()` |
| Predicted Final Marks   | 0 – 100    | `generatePrediction()` |
| Predicted SGPA          | 0 – 10     | `generatePrediction()` |
| Predicted CGPA (Next)   | 0 – 10     | `generatePrediction()` |
| Risk Score              | 0 – 100    | `computeRiskScore()` |
| Risk Level              | LOW/MED/HIGH | `generatePrediction()` |
| Soft Skill Score        | 0 – 10     | `calcSoftSkillScore()` |
| SSI                     | 0 – 100    | `calcSSI()` |
| Placement Readiness     | 0 – 100    | `calcPlacementReadiness()` |

---

*This file is auto-maintained as part of the Engineering College Student Intelligence System project.*
