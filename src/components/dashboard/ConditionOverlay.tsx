"use client";

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { CONDITION_OVERLAY_DATA, COLORS } from "./mock-data";
import type { ConditionOverlayPoint } from "./mock-data";

interface TooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${COLORS.mist}`,
        borderRadius: 12,
        padding: "12px 16px",
        boxShadow: "0 4px 16px rgba(45,74,64,0.08)",
        minWidth: 140,
      }}
    >
      <p style={{ fontSize: 11, fontWeight: 600, color: COLORS.moss, marginBottom: 8, letterSpacing: "0.06em" }}>
        {label}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            fontSize: 12,
            color: COLORS.deep,
            marginBottom: 3,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                display: "inline-block",
                width: 8, height: 8,
                borderRadius: 2,
                background: entry.color,
                flexShrink: 0,
              }}
            />
            <span>{entry.name}</span>
          </div>
          <span style={{ fontWeight: 600, color: COLORS.lake }}>
            {entry.name === "수면" ? `${entry.value}h` : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface Props {
  data?: ConditionOverlayPoint[];
}

export default function ConditionOverlay({ data }: Props) {
  const chartData = data ?? CONDITION_OVERLAY_DATA;
  const isReal = !!data;
  const hasConditionData = chartData.some((d) => d.sleepHours > 0);

  return (
    <div>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: COLORS.deep, marginBottom: 4 }}>
        감정 × 수면 상관관계
      </h3>
      <p style={{ fontSize: 11, color: COLORS.pond, marginBottom: 16 }}>
        {isReal && !hasConditionData
          ? "컨디션 기록을 추가하면 상관관계를 확인할 수 있어요"
          : "수면이 짧을수록 감정 강도가 높아지는 패턴을 확인하세요"}
      </p>
      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart
          data={chartData}
          margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.mist} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: COLORS.moss }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            yAxisId="sleep"
            orientation="left"
            domain={[0, 12]}
            tick={{ fontSize: 10, fill: COLORS.pond }}
            tickLine={false}
            axisLine={false}
            tickCount={4}
          />
          <YAxis
            yAxisId="mood"
            orientation="right"
            domain={[0, 10]}
            tick={{ fontSize: 10, fill: COLORS.pond }}
            tickLine={false}
            axisLine={false}
            tickCount={4}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="square"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, paddingTop: 12, color: COLORS.deep }}
          />
          <Bar
            yAxisId="sleep"
            dataKey="sleepHours"
            name="수면"
            fill={COLORS.condSleep}
            fillOpacity={0.45}
            radius={[4, 4, 0, 0]}
            barSize={28}
          />
          <Line
            yAxisId="mood"
            type="monotone"
            dataKey="moodIntensity"
            name="감정 강도"
            stroke={COLORS.anxious}
            strokeWidth={2.5}
            dot={{ r: 4, fill: COLORS.anxious, strokeWidth: 0 }}
            activeDot={{ r: 6, fill: COLORS.anxious, stroke: "#fff", strokeWidth: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
