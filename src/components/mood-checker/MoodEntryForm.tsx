"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import MoodButton from "./MoodButton";
import IntensitySlider from "./IntensitySlider";
import ConditionForm from "@/components/condition/ConditionForm";
import AxisBridge from "./AxisBridge";
import { saveMoodEntry, saveConditionEntry } from "@/app/actions/mood";
import { determineAxis } from "@/lib/routing";
import type { PrimaryMood } from "@/types/mood";
import type { ConditionEntryInsert } from "@/types/condition";
import type { DetermineAxisResult } from "@/lib/routing";
import type { Axis } from "@/types/session";
import { MOOD_LABELS } from "@/types/mood";

/* ── 컬러 팔레트 ── */
const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

/** 감정 선택 버튼 순서 — 부정→중립→긍정 스펙트럼 */
const ALL_MOODS: PrimaryMood[] = [
  "anxious", "low", "sad", "irritated", "exhausted", "complex",
  "flat", "normal",
  "okay", "peaceful", "satisfied", "happy",
];

/* ── 진행 상태 ── */
type Step = "mood" | "condition" | "bridge";

/* ── 진행 바 ── */
function ProgressDots({ step }: { step: Step }) {
  const steps: Step[] = ["mood", "condition", "bridge"];
  const currentIdx = steps.indexOf(step);
  return (
    <div style={{ display: "flex", gap: 4, marginBottom: 28 }}>
      {steps.map((s, i) => (
        <div
          key={s}
          style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i < currentIdx ? C.lake : i === currentIdx ? C.moss : C.mist,
            transition: "background 0.3s",
          }}
        />
      ))}
    </div>
  );
}

/* ── 슬라이드 전환 variants ── */
const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -40 : 40, opacity: 0 }),
};

/* ── 메인 컴포넌트 ── */

interface MoodEntryFormProps {
  /** 세션 축 확정 후 호출 (세션 페이지로 라우팅) */
  onAxisSelected?: (
    axis: Axis,
    moodEntryId: string,
    moods: PrimaryMood[],
    intensity: number,
    journal: string
  ) => void;
}

export default function MoodEntryForm({ onAxisSelected }: MoodEntryFormProps) {
  /* 단계 */
  const [step, setStep] = useState<Step>("mood");
  const [slideDir, setSlideDir] = useState(1);

  /* 감정 입력 */
  const [selectedMoods, setSelectedMoods] = useState<PrimaryMood[]>([]);
  const [intensity, setIntensity] = useState(5);
  const [journal, setJournal] = useState("");

  /* 저장 결과 */
  const [moodEntryId, setMoodEntryId] = useState<string | null>(null);
  const [routingResult, setRoutingResult] = useState<DetermineAxisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  /* ── 감정 토글 ── */
  function toggleMood(mood: PrimaryMood) {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
    );
  }

  /* ── Step 1: 감정 저장 → 컨디션 단계로 ── */
  function handleMoodNext() {
    if (selectedMoods.length === 0) return;
    setErrorMsg(null);

    startTransition(async () => {
      const result = await saveMoodEntry({
        primary_moods: selectedMoods,
        intensity,
        journal: journal.trim() || undefined,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      setMoodEntryId(result.moodEntryId);
      // 컨디션 없이 라우팅 결과 미리 계산 (나중에 컨디션으로 재계산 가능)
      const routing = determineAxis({ primary_moods: selectedMoods, intensity });
      setRoutingResult(routing);

      advance("condition");
    });
  }

  /* ── Step 2: 컨디션 저장 → 브릿지 단계로 ── */
  async function handleConditionSave(data: ConditionEntryInsert) {
    if (!moodEntryId) return;
    setErrorMsg(null);

    startTransition(async () => {
      const result = await saveConditionEntry(moodEntryId, data);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      // 컨디션까지 포함한 라우팅 재계산
      const routing = determineAxis(
        { primary_moods: selectedMoods, intensity },
        {
          sleep_hours:      data.sleep_hours      ?? null,
          sleep_quality:    data.sleep_quality    ?? null,
          caffeine:         data.caffeine         ?? null,
          fatigue:          data.fatigue          ?? null,
          meal:             data.meal             ?? null,
          period:           data.period           ?? null,
          exercise:         data.exercise         ?? null,
          sunshine:         data.sunshine         ?? null,
          screen_time_long: data.screen_time_long ?? null,
          social_heavy:     data.social_heavy     ?? null,
          alone_time:       data.alone_time       ?? null,
          sedentary:        data.sedentary        ?? null,
          late_night:       data.late_night       ?? null,
          body_discomfort:  data.body_discomfort  ?? null,
        }
      );
      setRoutingResult(routing);
      advance("bridge");
    });
  }

  /* ── Step 2 건너뛰기 ── */
  function handleConditionSkip() {
    advance("bridge");
  }

  /* ── Step 3: 축 선택 완료 ── */
  function handleAxisSelected(axis: Axis) {
    onAxisSelected?.(axis, moodEntryId ?? "", selectedMoods, intensity, journal);
  }

  /* ── 단계 이동 헬퍼 ── */
  function advance(next: Step) {
    setSlideDir(1);
    setStep(next);
  }
  function goBack() {
    setSlideDir(-1);
    setStep((prev) =>
      prev === "bridge" ? "condition" : prev === "condition" ? "mood" : "mood"
    );
  }

  /* ── 렌더 ── */
  return (
    <div
      style={{
        background: C.mist,
        borderRadius: 24,
        padding: "32px 28px",
        boxShadow: "0 4px 32px rgba(45,74,64,0.10)",
        maxWidth: 480,
        width: "100%",
        overflow: "hidden",
      }}
    >
      <ProgressDots step={step} />

      <AnimatePresence mode="wait" custom={slideDir}>
        {/* ══ STEP 1: 감정 선택 ══ */}
        {step === "mood" && (
          <motion.div
            key="mood"
            custom={slideDir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 10, fontWeight: 600, color: C.moss,
                textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 6 }}>
                오늘의 감정
              </p>
              <h2 style={{ fontFamily: "var(--font-display, serif)",
                fontSize: 20, fontWeight: 700, color: C.deep, lineHeight: 1.4, marginBottom: 6 }}>
                지금 느낌을 골라보세요
              </h2>
              <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.6 }}>
                여러 개를 동시에 선택할 수 있어요. 정확하지 않아도 괜찮습니다.
              </p>
            </div>

            {/* 감정 버튼 3×2 그리드 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
              gap: 8, marginBottom: 28 }}>
              {ALL_MOODS.map((mood) => (
                <MoodButton
                  key={mood}
                  mood={mood}
                  selected={selectedMoods.includes(mood)}
                  onToggle={toggleMood}
                />
              ))}
            </div>

            {/* 선택된 감정 표시 */}
            <AnimatePresence>
              {selectedMoods.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ overflow: "hidden", marginBottom: 24 }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                    {selectedMoods.map((m) => (
                      <span key={m} style={{ padding: "4px 10px", borderRadius: 9999,
                        background: "#fff", fontSize: 11, color: C.lake,
                        fontWeight: 600, border: `1px solid ${C.pond}` }}>
                        {MOOD_LABELS[m]}
                      </span>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 감정 강도 슬라이더 */}
            <div style={{ background: "#fff", borderRadius: 16, padding: "20px 18px",
              marginBottom: 24, boxShadow: "0 1px 8px rgba(45,74,64,0.04)" }}>
              <IntensitySlider
                value={intensity}
                onChange={setIntensity}
                label="전반적인 감정 강도"
              />
            </div>

            {/* 한 줄 기록 */}
            <div style={{ marginBottom: 28 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.deep,
                display: "block", marginBottom: 8 }}>
                한 줄 기록 <span style={{ fontWeight: 400, color: C.moss }}>(선택)</span>
              </label>
              <textarea
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                placeholder="지금 느낌을 짧게 적어볼까요? 예: 회의 끝나고도 계속 마음이 쫓겼다"
                rows={2}
                maxLength={200}
                style={{
                  width: "100%", padding: "12px 14px", borderRadius: 12,
                  border: `1.5px solid ${C.mist}`, background: "#fff",
                  fontSize: 13, color: C.deep, lineHeight: 1.6, resize: "none",
                  outline: "none", boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
                onFocus={(e) => { e.target.style.borderColor = C.lake; }}
                onBlur={(e) => { e.target.style.borderColor = C.mist; }}
              />
              <p style={{ fontSize: 10, color: C.pond, textAlign: "right",
                marginTop: 4 }}>
                {journal.length}/200
              </p>
            </div>

            {/* 에러 메시지 */}
            {errorMsg && (
              <p style={{ fontSize: 12, color: "#D9534F", marginBottom: 12 }}>
                ⚠ {errorMsg}
              </p>
            )}

            {/* 다음 버튼 */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleMoodNext}
              disabled={selectedMoods.length === 0 || isPending}
              style={{
                width: "100%", height: 48, borderRadius: 12, border: "none",
                background: selectedMoods.length === 0 || isPending ? C.pond : C.lake,
                color: C.cloud, fontSize: 14, fontWeight: 600,
                cursor: selectedMoods.length === 0 || isPending ? "not-allowed" : "pointer",
                transition: "background 0.2s",
              }}
            >
              {isPending ? "저장 중…" : "다음 — 컨디션 기록"}
            </motion.button>
          </motion.div>
        )}

        {/* ══ STEP 2: 컨디션 입력 ══ */}
        {step === "condition" && moodEntryId && (
          <motion.div
            key="condition"
            custom={slideDir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {errorMsg && (
              <p style={{ fontSize: 12, color: "#D9534F", marginBottom: 12 }}>
                ⚠ {errorMsg}
              </p>
            )}
            <ConditionForm
              moodEntryId={moodEntryId}
              onSave={handleConditionSave}
              onSkip={handleConditionSkip}
              isSaving={isPending}
            />
          </motion.div>
        )}

        {/* ══ STEP 3: 축 라우팅 브릿지 ══ */}
        {step === "bridge" && routingResult && (
          <motion.div
            key="bridge"
            custom={slideDir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <AxisBridge
              moods={selectedMoods}
              routingResult={routingResult}
              onSelectAxis={handleAxisSelected}
              onBack={goBack}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
