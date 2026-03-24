"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { MOOD_FLOW_DATA, COLORS } from "./mock-data";
import type { MoodFlowPoint } from "./mock-data";

const SERIES = [
  { key: "anxious",   label: "불안",   color: COLORS.anxious },
  { key: "low",       label: "무기력", color: COLORS.low },
  { key: "sensitive", label: "짜증",   color: COLORS.sensitive },
  { key: "okay",      label: "괜찮음", color: COLORS.okay },
] as const;

interface CustomTooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${COLORS.mist}`,
        borderRadius: 12,
        padding: "12px 16px",
        boxShadow: "0 4px 16px rgba(45,74,64,0.08)",
      }}
    >
      <p
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: COLORS.moss,
          marginBottom: 8,
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            color: COLORS.deep,
            marginBottom: 3,
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: entry.color,
              flexShrink: 0,
            }}
          />
          <span style={{ minWidth: 48 }}>{entry.name}</span>
          <span style={{ fontWeight: 600, color: COLORS.lake }}>
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface Props {
  data?: MoodFlowPoint[];
  dateRange?: string;
}

export default function MoodFlowChart({ data, dateRange }: Props) {
  const chartData = data ?? MOOD_FLOW_DATA;
  const isReal = !!data;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
        <h3 style={{ fontSize: 13, fontWeight: 700, color: COLORS.deep }}>
          이번 주 감정 흐름
        </h3>
        <span style={{ fontSize: 11, color: COLORS.moss }}>
          {dateRange ?? "3.12 – 3.18"}
        </span>
        {!isReal && (
          <span style={{ fontSize: 10, color: COLORS.pond, marginLeft: 4 }}>
            (예시 데이터)
          </span>
        )}
      </div>
      <p style={{ fontSize: 11, color: COLORS.pond, marginBottom: 16 }}>
        감정 강도(0–10) 기준 · 하루 최고 강도로 표시됩니다
      </p>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart
          data={chartData}
          margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
        >
          <defs>
            {SERIES.map(({ key, color }) => (
              <linearGradient
                key={key}
                id={`grad-${key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={COLORS.mist}
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: COLORS.moss }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 10]}
            tick={{ fontSize: 10, fill: COLORS.pond }}
            tickLine={false}
            axisLine={false}
            tickCount={6}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, paddingTop: 12, color: COLORS.deep }}
          />
          {SERIES.map(({ key, label, color }) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              name={label}
              stroke={color}
              strokeWidth={2}
              fill={`url(#grad-${key})`}
              dot={{ r: 3, fill: color, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: color, strokeWidth: 2, stroke: "#fff" }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
