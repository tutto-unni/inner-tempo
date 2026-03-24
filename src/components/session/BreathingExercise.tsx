"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const C = {
  cloud: "#F5F7F6",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
};

// 3사이클 × (들이쉬기 3s + 내쉬기 4s) = 21s ≈ 20초
const INHALE_SEC = 3;
const EXHALE_SEC = 4;
const TOTAL_CYCLES = 3;

type BreathPhase = "inhale" | "exhale";
type Phase = "offer" | "breathing" | "checkin" | "done";

export type BreathingResult = "similar" | "better" | "unclear";

interface BreathingExerciseProps {
  onComplete: (result: BreathingResult) => void;
  onSkip: () => void;
}

const CHECKIN_OPTIONS: { key: BreathingResult; label: string }[] = [
  { key: "better",  label: "조금 편해졌어요" },
  { key: "similar", label: "비슷해요" },
  { key: "unclear", label: "잘 모르겠어요" },
];

export default function BreathingExercise({ onComplete, onSkip }: BreathingExerciseProps) {
  const [phase, setPhase] = useState<Phase>("offer");
  const [breathPhase, setBreathPhase] = useState<BreathPhase>("inhale");
  const [cycle, setCycle] = useState(0);  // 0-based, 0..TOTAL_CYCLES-1
  const [secondsLeft, setSecondsLeft] = useState(INHALE_SEC);

  const runBreathing = useCallback(async () => {
    for (let c = 0; c < TOTAL_CYCLES; c++) {
      setCycle(c);

      // 들이쉬기
      setBreathPhase("inhale");
      for (let s = INHALE_SEC; s >= 1; s--) {
        setSecondsLeft(s);
        await wait(1000);
      }

      // 내쉬기
      setBreathPhase("exhale");
      for (let s = EXHALE_SEC; s >= 1; s--) {
        setSecondsLeft(s);
        await wait(1000);
      }
    }

    // 호흡 완료 → 체크인 화면
    setPhase("checkin");
  }, []);

  function handleStart() {
    setPhase("breathing");
  }

  // 호흡 시작 시 runBreathing 실행
  useEffect(() => {
    if (phase === "breathing") {
      runBreathing();
    }
  }, [phase, runBreathing]);

  function handleCheckin(result: BreathingResult) {
    setPhase("done");
    // 짧은 딜레이 후 완료 콜백
    setTimeout(() => onComplete(result), 1000);
  }

  // ── 원 크기 ──
  const circleExpanded = phase === "breathing" && breathPhase === "inhale";
  const circleScale = circleExpanded ? 1.3 : 1.0;
  const breathDuration = breathPhase === "inhale" ? INHALE_SEC : EXHALE_SEC;

  // ── 사이클 진행 도트 ──
  const cycleDots = Array.from({ length: TOTAL_CYCLES });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "32px 24px",
        gap: 0,
        minHeight: 320,
      }}
    >
      <AnimatePresence mode="wait">

        {/* ── 제안 화면 ── */}
        {phase === "offer" && (
          <motion.div
            key="offer"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            style={{ width: "100%", textAlign: "center" }}
          >
            <span style={{ fontSize: 36 }}>🌬️</span>
            <p
              style={{
                fontFamily: "var(--font-display, serif)",
                fontSize: 17,
                fontWeight: 700,
                color: C.deep,
                marginTop: 16,
                marginBottom: 8,
                lineHeight: 1.5,
              }}
            >
              지금 20초만 같이
              <br />
              숨을 고를까요?
            </p>
            <p style={{ fontSize: 13, color: C.moss, marginBottom: 32, lineHeight: 1.6 }}>
              들이쉬기 3초 · 내쉬기 4초 · 3회
            </p>

            <button
              onClick={handleStart}
              style={{
                width: "100%",
                height: 48,
                borderRadius: 12,
                border: "none",
                background: C.lake,
                color: C.cloud,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                marginBottom: 12,
              }}
            >
              같이 해볼게요
            </button>
            <button
              onClick={onSkip}
              style={{
                width: "100%",
                height: 40,
                borderRadius: 12,
                border: "none",
                background: "transparent",
                color: C.pond,
                fontSize: 13,
                cursor: "pointer",
                textDecoration: "underline",
                textUnderlineOffset: 3,
              }}
            >
              바로 이야기할게요
            </button>
          </motion.div>
        )}

        {/* ── 호흡 화면 ── */}
        {phase === "breathing" && (
          <motion.div
            key="breathing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}
          >
            {/* 사이클 도트 */}
            <div style={{ display: "flex", gap: 6, marginBottom: 28 }}>
              {cycleDots.map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background:
                      i < cycle
                        ? C.lake
                        : i === cycle
                        ? C.moss
                        : C.mist,
                    transition: "background 0.4s",
                  }}
                />
              ))}
            </div>

            {/* 호흡 원 */}
            <div style={{ position: "relative", width: 160, height: 160, marginBottom: 36 }}>
              {/* 배경 링 */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  border: `2px solid ${C.mist}`,
                }}
              />
              {/* 메인 원 */}
              <motion.div
                animate={{ scale: circleScale }}
                transition={{ duration: breathDuration, ease: "easeInOut" }}
                style={{
                  position: "absolute",
                  inset: 16,
                  borderRadius: "50%",
                  background: `radial-gradient(circle at 40% 40%, ${C.pond}, ${C.lake})`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: circleExpanded ? `0 0 32px ${C.lake}44` : "none",
                }}
              />

              {/* 카운트다운 */}
              <AnimatePresence mode="wait">
                <motion.span
                  key={secondsLeft}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 22,
                    fontWeight: 700,
                    color: C.cloud,
                    fontFamily: "var(--font-display, serif)",
                    userSelect: "none",
                  }}
                >
                  {secondsLeft}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* 단계 라벨 */}
            <AnimatePresence mode="wait">
              <motion.p
                key={breathPhase}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: C.deep,
                  fontFamily: "var(--font-display, serif)",
                  textAlign: "center",
                }}
              >
                {breathPhase === "inhale" ? "천천히 들이쉬세요" : "길게 내쉬세요"}
              </motion.p>
            </AnimatePresence>

            <p style={{ fontSize: 12, color: C.pond, marginTop: 8 }}>
              {cycle + 1} / {TOTAL_CYCLES} 번째
            </p>
          </motion.div>
        )}

        {/* ── 체크인 화면 ── */}
        {phase === "checkin" && (
          <motion.div
            key="checkin"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            style={{ width: "100%", textAlign: "center" }}
          >
            <span style={{ fontSize: 32 }}>🌿</span>
            <p
              style={{
                fontFamily: "var(--font-display, serif)",
                fontSize: 16,
                fontWeight: 700,
                color: C.deep,
                marginTop: 16,
                marginBottom: 24,
              }}
            >
              지금은 어떤가요?
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
              {CHECKIN_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => handleCheckin(opt.key)}
                  style={{
                    width: "100%",
                    height: 48,
                    borderRadius: 12,
                    border: `1.5px solid ${C.mist}`,
                    background: "#fff",
                    color: C.deep,
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLButtonElement).style.borderColor = C.lake;
                    (e.target as HTMLButtonElement).style.background = C.mist;
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLButtonElement).style.borderColor = C.mist;
                    (e.target as HTMLButtonElement).style.background = "#fff";
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── 완료 화면 ── */}
        {phase === "done" && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            style={{ textAlign: "center" }}
          >
            <span style={{ fontSize: 36 }}>✦</span>
            <p
              style={{
                fontSize: 14,
                color: C.moss,
                marginTop: 12,
                fontFamily: "var(--font-display, serif)",
              }}
            >
              잠깐 멈춰줘서 고마워요.
            </p>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
