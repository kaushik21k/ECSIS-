interface RiskBadgeProps {
  level: "LOW" | "MEDIUM" | "HIGH" | null | undefined;
}

const styles: Record<string, { bg: string; color: string; border: string }> = {
  LOW: { bg: "rgba(73,197,182,0.08)", color: "#49c5b6", border: "rgba(73,197,182,0.2)" },
  MEDIUM: { bg: "rgba(245,158,11,0.08)", color: "#fbbf24", border: "rgba(245,158,11,0.2)" },
  HIGH: { bg: "rgba(239,68,68,0.08)", color: "#f87171", border: "rgba(239,68,68,0.2)" },
};

export default function RiskBadge({ level }: RiskBadgeProps) {
  if (!level) return <span style={{ color: "var(--grey-3)", fontSize: "0.85rem" }}>—</span>;
  const s = styles[level];
  return (
    <span style={{
      display: "inline-flex",
      alignItems: "center",
      gap: "4px",
      padding: "4px 10px",
      borderRadius: "16px",
      fontFamily: "var(--font-secondary, monospace)",
      fontSize: "0.75rem",
      fontWeight: 700,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      background: s.bg,
      color: s.color,
      border: `1px solid ${s.border}`,
    }}>
      {level === "HIGH" && <span>⚠</span>}
      {level} RISK
    </span>
  );
}
