"use client";

import { CHANGE_STATS, COLORS } from "./mock-data";

interface StatCardProps {
  value: string;
  label: string;
  isPositive: boolean;
}

function StatCard({ value, label, isPositive }: StatCardProps) {
  const valueColor = isPositive ? COLORS.lake : COLORS.burnout;
  return (
    <div
      style={{
        flex: 1,
        textAlign: "center",
        padding: "12px 8px",
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-display, serif)",
          fontSize: 26,
          fontWeight: 700,
          color: valueColor,
          lineHeight: 1.1,
          marginBottom: 4,
        }}
      >
        {value}
      </p>
      <p style={{ fontSize: 10, color: COLORS.moss, lineHeight: 1.4 }}>{label}</p>
    </div>
  );
}

export default function ChangeTracker() {
  const stats: StatCardProps[] = [
    {
      value: `+${CHANGE_STATS.okayRatioChange}%`,
      label: '"괜찮음" 비율\n지난 달 대비',
      isPositive: true,
    },
    {
      value: `${CHANGE_STATS.burnoutChange}%`,
      label: "번아웃 빈도\n지난 달 대비",
      isPositive: false,
    },
    {
      value: `${CHANGE_STATS.averageIntensityChange}`,
      label: "평균 강도 변화\n(10점 기준)",
      isPositive: false,
    },
    {
      value: `${CHANGE_STATS.sessionCompletedThisWeek}회`,
      label: "이번 주\n완료 세션",
      isPositive: true,
    },
  ];

  return (
    <div>
      <h3
        style={{
          fontSize: 13,
          fontWeight: 700,
          color: COLORS.deep,
          marginBottom: 4,
        }}
      >
        이번 달 변화 추적
      </h3>
      <p style={{ fontSize: 11, color: COLORS.pond, marginBottom: 16 }}>
        지난 달 대비 감정 분포 변화
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 1,
          background: COLORS.mist,
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        {stats.map((stat, i) => (
          <div
            key={i}
            style={{ background: "#fff", padding: "2px" }}
          >
            <StatCard {...stat} />
          </div>
        ))}
      </div>
    </div>
  );
}
