"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ConditionEntryInsert, SleepQuality, MealStatus } from "@/types/condition";
import {
  SLEEP_QUALITY_LABELS,
  MEAL_STATUS_LABELS,
} from "@/types/condition";

/* ── 컬러 팔레트 ── */
const C = {
  cloud: "#F5F7F6",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
  condSleep:    "#8B9FBF",
  condCaffeine: "#A68B6B",
  condAlcohol:  "#C47D7D",
  condPeriod:   "#D4A0B9",
  condMeal:     "#8FAA7B",
  condExercise: "#6BA5A0",
};

/* ── 재사용 소컴포넌트 ── */

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontSize: 10, fontWeight: 600, color: C.moss,
      textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 10 }}>
      {children}
    </p>
  );
}

function SliderRow({
  label, emoji, value, min, max, step, unit, color, onChange,
}: {
  label: string; emoji: string; value: number;
  min: number; max: number; step: number; unit: string;
  color: string; onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  // label 텍스트를 id로 안전하게 변환 (접근성)
  const inputId = `slider-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between",
        alignItems: "baseline", marginBottom: 8 }}>
        <label
          htmlFor={inputId}
          style={{ fontSize: 13, color: C.deep, display: "flex",
            alignItems: "center", gap: 6, cursor: "pointer" }}
        >
          <span aria-hidden="true">{emoji}</span>
          <span style={{ fontWeight: 500 }}>{label}</span>
        </label>
        <span style={{ fontSize: 14, fontWeight: 700, color }} aria-live="polite">
          {value}{unit}
        </span>
      </div>
      <div style={{ position: "relative", height: 28 }}>
        <div aria-hidden="true" style={{ position: "absolute", top: "50%", left: 0, right: 0,
          height: 6, transform: "translateY(-50%)", background: C.mist, borderRadius: 3, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`,
            background: color, borderRadius: 3, transition: "width 0.1s" }} />
        </div>
        <input
          id={inputId}
          name={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ position: "absolute", top: 0, left: 0, width: "100%",
            height: "100%", opacity: 0, cursor: "pointer", margin: 0 }}
        />
        <div aria-hidden="true" style={{ position: "absolute", top: "50%",
          left: `calc(${pct}% - 10px)`, transform: "translateY(-50%)",
          width: 20, height: 20, borderRadius: "50%", background: color,
          border: "3px solid #fff", boxShadow: `0 2px 8px ${color}55`,
          pointerEvents: "none", transition: "left 0.1s" }} />
      </div>
    </div>
  );
}

function ToggleChip({
  label, emoji, active, color, onClick,
}: {
  label: string; emoji: string; active: boolean; color: string; onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "8px 14px", borderRadius: 9999,
        border: active ? `1.5px solid ${color}` : `1.5px solid ${C.mist}`,
        background: active ? `${color}18` : "#fff",
        color: active ? color : C.deep,
        fontSize: 12, fontWeight: active ? 600 : 400,
        cursor: "pointer", transition: "all 0.2s",
      }}
    >
      <span style={{ fontSize: 14 }}>{emoji}</span>
      {label}
    </motion.button>
  );
}

function ThreeChoice<T extends string>({
  options, labels, value, color, onChange,
}: {
  options: T[]; labels: Record<T, string>;
  value: T | null; color: string;
  onChange: (v: T) => void;
}) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onChange(opt)}
          style={{
            flex: 1, padding: "8px 4px", borderRadius: 10, fontSize: 12,
            fontWeight: value === opt ? 600 : 400,
            border: value === opt ? `1.5px solid ${color}` : `1.5px solid ${C.mist}`,
            background: value === opt ? `${color}18` : "#fff",
            color: value === opt ? color : C.deep, cursor: "pointer",
            transition: "all 0.2s",
          }}>
          {labels[opt]}
        </button>
      ))}
    </div>
  );
}

/* ── 메인 컴포넌트 ── */

interface ConditionFormProps {
  moodEntryId: string;
  onSave: (data: ConditionEntryInsert) => Promise<void>;
  onSkip: () => void;
  isSaving: boolean;
}

export default function ConditionForm({
  onSave, onSkip, isSaving,
}: ConditionFormProps) {
  const [sleepHours, setSleepHours] = useState(7);
  const [sleepQuality, setSleepQuality] = useState<SleepQuality | null>(null);
  const [caffeine, setCaffeine] = useState(0);
  const [alcohol, setAlcohol] = useState(0);
  const [meal, setMeal] = useState<MealStatus | null>(null);
  const [fatigue, setFatigue] = useState(2);
  const [period, setPeriod] = useState(false);
  const [exercise, setExercise] = useState(false);
  // 생활 패턴 기타
  const [sunshine, setSunshine] = useState(false);
  const [screenTimeLong, setScreenTimeLong] = useState(false);
  const [socialHeavy, setSocialHeavy] = useState(false);
  const [aloneTime, setAloneTime] = useState(false);
  const [sedentary, setSedentary] = useState(false);
  const [lateNight, setLateNight] = useState(false);
  const [bodyDiscomfort, setBodyDiscomfort] = useState(false);

  function buildPayload(): ConditionEntryInsert {
    return {
      sleep_hours: sleepHours,
      sleep_quality: sleepQuality ?? undefined,
      caffeine,
      alcohol,
      meal: meal ?? undefined,
      fatigue,
      period,
      exercise,
      sunshine,
      screen_time_long: screenTimeLong,
      social_heavy: socialHeavy,
      alone_time: aloneTime,
      sedentary,
      late_night: lateNight,
      body_discomfort: bodyDiscomfort,
    };
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        style={{ display: "flex", flexDirection: "column", gap: 0 }}
      >
        {/* 헤더 */}
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 10, fontWeight: 600, color: C.moss,
            textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 6 }}>
            컨디션 기록
          </p>
          <h2 style={{ fontFamily: "var(--font-display, serif)",
            fontSize: 20, fontWeight: 700, color: C.deep, lineHeight: 1.4, marginBottom: 6 }}>
            오늘의 컨디션을 체크해 볼까요?
          </h2>
          <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.6 }}>
            감정과 컨디션을 함께 보면 '왜 오늘 이런 기분인지'를 이해하는 데 도움이 돼요.
          </p>
        </div>

        {/* 수면 */}
        <div style={{ marginBottom: 24 }}>
          <SectionTitle>😴 수면</SectionTitle>
          <SliderRow label="수면 시간" emoji="💤" value={sleepHours}
            min={0} max={12} step={0.5} unit="h" color={C.condSleep}
            onChange={setSleepHours} />
          <div style={{ marginTop: -4 }}>
            <p style={{ fontSize: 11, color: C.pond, marginBottom: 8 }}>수면의 질</p>
            <ThreeChoice
              options={["good", "moderate", "restless"] as SleepQuality[]}
              labels={SLEEP_QUALITY_LABELS}
              value={sleepQuality}
              color={C.condSleep}
              onChange={setSleepQuality}
            />
          </div>
        </div>

        {/* 피로도 */}
        <div style={{ marginBottom: 24 }}>
          <SectionTitle>🔋 피로도</SectionTitle>
          <SliderRow label="체감 피로" emoji="🔋" value={fatigue}
            min={0} max={5} step={1} unit="/5" color={C.condCaffeine}
            onChange={setFatigue} />
        </div>

        {/* 섭취 */}
        <div style={{ marginBottom: 24 }}>
          <SectionTitle>☕ 섭취</SectionTitle>
          <SliderRow label="카페인" emoji="☕" value={caffeine}
            min={0} max={6} step={1} unit="잔" color={C.condCaffeine}
            onChange={setCaffeine} />
          <SliderRow label="알코올" emoji="🍺" value={alcohol}
            min={0} max={6} step={1} unit="잔" color={C.condAlcohol}
            onChange={setAlcohol} />
          <div>
            <p style={{ fontSize: 11, color: C.pond, marginBottom: 8 }}>식사 상태</p>
            <ThreeChoice
              options={["well", "light", "skipped"] as MealStatus[]}
              labels={MEAL_STATUS_LABELS}
              value={meal}
              color={C.condMeal}
              onChange={setMeal}
            />
          </div>
        </div>

        {/* 기타 */}
        <div style={{ marginBottom: 32 }}>
          <SectionTitle>기타 · 오늘의 패턴</SectionTitle>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <ToggleChip label="운동 했어요" emoji="🏃" active={exercise}
              color={C.condExercise} onClick={() => setExercise((p) => !p)} />
            <ToggleChip label="햇빛 봤어요" emoji="☀️" active={sunshine}
              color={C.condExercise} onClick={() => setSunshine((p) => !p)} />
            <ToggleChip label="혼자 시간이 있었어요" emoji="🌙" active={aloneTime}
              color={C.condSleep} onClick={() => setAloneTime((p) => !p)} />
            <ToggleChip label="사람 많이 만났어요" emoji="👥" active={socialHeavy}
              color={C.condCaffeine} onClick={() => setSocialHeavy((p) => !p)} />
            <ToggleChip label="오래 앉아 있었어요" emoji="🪑" active={sedentary}
              color={C.condCaffeine} onClick={() => setSedentary((p) => !p)} />
            <ToggleChip label="화면 오래 봤어요" emoji="📱" active={screenTimeLong}
              color={C.condAlcohol} onClick={() => setScreenTimeLong((p) => !p)} />
            <ToggleChip label="늦게 잤어요" emoji="🌛" active={lateNight}
              color={C.condSleep} onClick={() => setLateNight((p) => !p)} />
            <ToggleChip label="몸이 좀 불편해요" emoji="🤕" active={bodyDiscomfort}
              color={C.condAlcohol} onClick={() => setBodyDiscomfort((p) => !p)} />
            <ToggleChip label="생리 중이에요" emoji="🩸" active={period}
              color={C.condPeriod} onClick={() => setPeriod((p) => !p)} />
          </div>
        </div>

        {/* 버튼 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => onSave(buildPayload())}
            disabled={isSaving}
            style={{
              height: 48, borderRadius: 12, border: "none",
              background: isSaving ? C.pond : C.lake, color: C.cloud,
              fontSize: 14, fontWeight: 600, cursor: isSaving ? "not-allowed" : "pointer",
              transition: "background 0.2s",
            }}
          >
            {isSaving ? "저장 중…" : "저장하고 세션 시작하기"}
          </motion.button>

          {/* "다음에 기록하기" — 디자인 가이드 원칙: 눈에 띄지 않게 배치 */}
          <button
            type="button"
            onClick={onSkip}
            style={{
              height: 40, borderRadius: 12, border: "none", background: "transparent",
              color: C.pond, fontSize: 13, fontWeight: 400,
              cursor: "pointer", textDecoration: "underline",
              textUnderlineOffset: 3,
            }}
          >
            다음에 기록하기
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
