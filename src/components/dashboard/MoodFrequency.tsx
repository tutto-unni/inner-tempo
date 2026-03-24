"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { MOOD_FREQUENCY_DATA, COLORS } from "./mock-data";
import type { MoodFrequencyItem } from "./mock-data";
import type { PieLabelRenderProps } from "recharts";

function renderCustomLabel(props: PieLabelRenderProps) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
  if (
    cx === undefined || cy === undefined || midAngle === undefined ||
    innerRadius === undefined || outerRadius === undefined ||
    percent === undefined || percent < 0.08
  ) return null;

  const RADIAN = Math.PI / 180;
  const r =
    (innerRadius as number) +
    ((outerRadius as number) - (innerRadius as number)) * 0.5;
  const x = (cx as number) + r * Math.cos(-(midAngle as number) * RADIAN);
  const y = (cy as number) + r * Math.sin(-(midAngle as number) * RADIAN);

  return (
    <text
      x={x} y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fill="#fff"
      fontSize={10}
      fontWeight={600}
    >
      {`${Math.round((percent as number) * 100)}%`}
    </text>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; payload: { color: string; textColor: string }; total: number }[];
}

function CustomTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const { name, value, payload: item } = payload[0];
  const total = payload[0].total ?? 1;
  return (
    <div
      style={{
        background: "#fff",
        border: `1px solid ${COLORS.mist}`,
        borderRadius: 10,
        padding: "10px 14px",
        boxShadow: "0 4px 16px rgba(45,74,64,0.08)",
      }}
    >
      <span style={{ fontSize: 11, color: item.textColor, fontWeight: 600 }}>
        {name}
      </span>
      <span style={{ fontSize: 12, color: COLORS.deep, marginLeft: 8 }}>
        {value}회 ({Math.round((value / total) * 100)}%)
      </span>
    </div>
  );
}

interface Props {
  data?: MoodFrequencyItem[];
}

export default function MoodFrequency({ data }: Props) {
  const chartData = data ?? MOOD_FREQUENCY_DATA;
  const isReal = !!data;
  const total = chartData.reduce((s, d) => s + d.value, 0);
  const sorted = [...chartData].sort((a, b) => b.value - a.value);
  const top3 = sorted.slice(0, 3);

  // 툴팁에 total을 주입하기 위한 데이터 변환
  const enriched = chartData.map((d) => ({ ...d, total }));

  return (
    <div>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: COLORS.deep, marginBottom: 4 }}>
        감정 빈도
      </h3>
      <p style={{ fontSize: 11, color: COLORS.pond, marginBottom: 16 }}>
        {isReal
          ? `이번 주 총 ${total}회 기록`
          : `이번 주 총 ${total}회 기록 (예시)`}
      </p>

      {total === 0 ? (
        <p style={{ fontSize: 12, color: COLORS.pond, textAlign: "center", padding: "24px 0" }}>
          아직 기록이 없어요
        </p>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ flexShrink: 0 }}>
            <ResponsiveContainer width={140} height={140}>
              <PieChart>
                <Pie
                  data={enriched}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={65}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={renderCustomLabel}
                  startAngle={90}
                  endAngle={-270}
                >
                  {enriched.map((entry, i) => (
                    <Cell key={i} fill={entry.color} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            <p
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: COLORS.moss,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: 4,
              }}
            >
              TOP {Math.min(3, top3.length)}
            </p>
            {top3.map((item, i) => (
              <div key={item.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: COLORS.pond, minWidth: 14 }}>
                  {i + 1}
                </span>
                <span
                  style={{
                    display: "inline-block",
                    width: 8, height: 8,
                    borderRadius: "50%",
                    background: item.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 12, color: COLORS.deep, fontWeight: 500 }}>
                  {item.name}
                </span>
                <span style={{ marginLeft: "auto", fontSize: 11, color: COLORS.moss, fontWeight: 600 }}>
                  {item.value}회
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
