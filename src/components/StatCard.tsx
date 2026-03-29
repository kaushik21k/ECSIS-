import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: "indigo" | "green" | "red" | "yellow" | "blue" | "purple" | "lime";
  trend?: { value: number; label: string };
  num?: string;
}

const iconColors: Record<string, { bg: string; color: string }> = {
  indigo: { bg: "rgba(99,102,241,0.1)", color: "#818cf8" },
  green: { bg: "rgba(34,197,94,0.1)", color: "#4ade80" },
  red: { bg: "rgba(239,68,68,0.1)", color: "#f87171" },
  yellow: { bg: "rgba(245,158,11,0.1)", color: "#fbbf24" },
  blue: { bg: "rgba(59,130,246,0.1)", color: "#60a5fa" },
  purple: { bg: "rgba(168,85,247,0.1)", color: "#c084fc" },
  lime: { bg: "rgba(73,197,182,0.1)", color: "#49c5b6" },
};

export default function StatCard({
  title, value, subtitle, icon: Icon, color = "indigo", trend, num,
}: StatCardProps) {
  const ic = iconColors[color] ?? iconColors.indigo;

  return (
    <div style={{
      background: "linear-gradient(150deg, rgba(255,255,255,0.78), rgba(255,255,255,0.62))",
      border: "1px solid var(--border)",
      borderRadius: "18px",
      padding: "20px 20px 18px",
      position: "relative",
      overflow: "hidden",
      transition: "all 0.26s ease",
      cursor: "default",
      animation: "fadeInUp 0.35s ease both",
      boxShadow: "0 18px 30px -24px rgba(15,23,42,0.55)",
      backdropFilter: "blur(12px)",
      WebkitBackdropFilter: "blur(12px)",
    }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(15,118,110,0.32)";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px) scale(1.01)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
        (e.currentTarget as HTMLDivElement).style.transform = "translateY(0) scale(1)";
      }}>

      <div style={{
        position: "absolute",
        right: "-36px",
        top: "-42px",
        width: "128px",
        height: "128px",
        borderRadius: "50%",
        background: `radial-gradient(circle, ${ic.bg}, rgba(255,255,255,0))`,
        pointerEvents: "none",
      }} />

      {/* Top lime bar on hover */}
      <div style={{
        position: "absolute",
        top: 0, left: 0, right: 0,
        height: "2px",
        background: `linear-gradient(90deg, transparent, ${ic.color}, transparent)`,
        opacity: 0.75,
        transition: "opacity 0.3s",
      }} />

      {/* Corner number */}
      {num && (
        <span style={{
          position: "absolute",
          top: "14px", right: "16px",
          fontFamily: "var(--font-secondary, monospace)",
          fontSize: "0.9rem",
          color: "var(--grey-2)",
          letterSpacing: "0.06em",
          fontWeight: 600,
        }}>{num}</span>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{
          width: "44px", height: "44px",
          borderRadius: "12px",
          background: `linear-gradient(140deg, ${ic.bg}, rgba(255,255,255,0.4))`,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
          border: "1px solid rgba(148,163,184,0.2)",
        }}>
          <Icon size={20} style={{ color: ic.color }} />
        </div>

        {trend && trend.value !== 0 && (
          <span style={{
            display: "inline-flex", alignItems: "center", gap: "3px",
            fontFamily: "var(--font-secondary, monospace)",
            fontSize: "0.75rem", fontWeight: 700,
            padding: "4px 8px",
            borderRadius: "20px",
            background: trend.value >= 0 ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
            color: trend.value >= 0 ? "var(--green)" : "var(--red)",
            letterSpacing: "0.04em",
          }}>
            {trend.value >= 0 ? "▲" : "▼"} {Math.abs(trend.value)}%
          </span>
        )}
      </div>

      {/* Value */}
      <div style={{
        fontFamily: "var(--font-secondary, monospace)",
        fontSize: "2.5rem",
        fontWeight: 700,
        letterSpacing: "-0.01em",
        color: "var(--grey-1)",
        marginBottom: "6px",
        lineHeight: 1,
        fontVariantNumeric: "tabular-nums",
        display: "flex",
        alignItems: "baseline",
        fontFeatureSettings: '"lnum"',
      }}>{value}</div>

      {/* Title */}
      <p style={{
        fontSize: "0.95rem",
        color: "var(--grey-2)",
        fontWeight: 600,
        letterSpacing: "0.02em",
      }}>{title}</p>

      {/* Subtitle */}
      {subtitle && (
        <p style={{
          fontSize: "0.8rem",
          color: "var(--grey-3)",
          marginTop: "6px",
          letterSpacing: "0.02em",
        }}>{subtitle}</p>
      )}

      {trend && (
        <p style={{
          fontFamily: "var(--font-secondary, monospace)",
          fontSize: "0.75rem",
          color: "var(--grey-3)",
          marginTop: "6px",
          letterSpacing: "0.04em",
        }}>{trend.label}</p>
      )}
    </div>
  );
}
