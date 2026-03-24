"use client";

import { useId } from "react";

const INTENSITY_LABELS: Record<number, string> = {
  0: "전혀 없음",
  2: "아주 약함",
  4: "약함",
  5: "보통",
  6: "강함",
  8: "매우 강함",
  10: "극도로 강함",
};

function getLabel(v: number) {
  const key = Math.round(v / 2) * 2;
  return INTENSITY_LABELS[key] ?? INTENSITY_LABELS[5];
}

/** 강도 값(0-10)에 따라 Still Water ↔ 감정 컬러 사이를 보간 */
function getTrackColor(value: number): string {
  if (value <= 3) return "#7BA396";   // moss — 안정
  if (value <= 6) return "#E8CF8A";   // sensitive — 중간
  return "#F0C5A8";                   // anxious — 높음
}

interface IntensitySliderProps {
  value: number;
  onChange: (v: number) => void;
  label?: string;
}

export default function IntensitySlider({
  value,
  onChange,
  label = "감정 강도",
}: IntensitySliderProps) {
  const id = useId();
  const fillPct = (value / 10) * 100;
  const trackColor = getTrackColor(value);

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 10,
        }}
      >
        <label
          htmlFor={id}
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: "#2D4A40",
            letterSpacing: "0.01em",
          }}
        >
          {label}
        </label>

        {/* 숫자 + 텍스트 라벨 */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 20,
              fontWeight: 700,
              color: trackColor,
              lineHeight: 1,
              transition: "color 0.3s",
            }}
          >
            {value}
          </span>
          <span style={{ fontSize: 11, color: "#7BA396" }}>
            / 10 · {getLabel(value)}
          </span>
        </div>
      </div>

      {/* 슬라이더 트랙 */}
      <div style={{ position: "relative", height: 32 }}>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            right: 0,
            height: 6,
            transform: "translateY(-50%)",
            background: "#E0EBE7",
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          {/* 채움 바 */}
          <div
            style={{
              height: "100%",
              width: `${fillPct}%`,
              background: trackColor,
              borderRadius: 3,
              transition: "width 0.12s ease-out, background 0.3s",
            }}
          />
        </div>

        {/* 실제 range input (시각적으로 투명하게 올림) */}
        <input
          id={id}
          type="range"
          min={0}
          max={10}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            opacity: 0,
            cursor: "pointer",
            margin: 0,
          }}
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={value}
          aria-valuetext={`${value}/10 ${getLabel(value)}`}
        />

        {/* 커스텀 핸들 */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: `calc(${fillPct}% - 10px)`,
            transform: "translateY(-50%)",
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: trackColor,
            border: "3px solid #fff",
            boxShadow: `0 2px 8px ${trackColor}66`,
            pointerEvents: "none",
            transition: "left 0.12s ease-out, background 0.3s, box-shadow 0.3s",
          }}
        />
      </div>

      {/* 0 ~ 10 눈금 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 6,
        }}
      >
        {[0, 2, 4, 6, 8, 10].map((n) => (
          <span
            key={n}
            style={{
              fontSize: 9,
              color: value >= n ? trackColor : "#B5CFC5",
              fontWeight: value === n ? 700 : 400,
              transition: "color 0.2s",
              minWidth: 8,
              textAlign: "center",
            }}
          >
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}
