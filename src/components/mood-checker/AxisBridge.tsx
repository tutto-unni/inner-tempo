"use client";

import { motion } from "framer-motion";
import type { DetermineAxisResult } from "@/lib/routing";
import { AXIS_ICONS, AXIS_LABELS } from "@/types/session";
import { buildIntentOptions } from "@/lib/routing";
import type { PrimaryMood } from "@/types/mood";
import type { Axis } from "@/types/session";

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

const AXIS_DESCRIPTIONS: Record<Axis, string> = {
  emotion_regulation: "지금 느끼는 감정을 알아차리고, 몸과 호흡으로 가라앉히는 연습을 해볼게요.",
  thought_reframe:    "머릿속을 가득 채운 생각을 꺼내 정리하고, 나를 지켜주는 해석으로 바꿔볼게요.",
  body_mind:          "몸이 보내는 신호를 듣고, 안전감을 되찾는 작은 루틴을 함께 해볼게요.",
  self_compassion:    "나와 나 사이의 관계를 돌보고, 스스로에게 다정한 말을 건네는 연습이에요.",
};

/* ── 스코어 바 (모호할 때 전체 점수 시각화) ── */
function ScoreBar({ score, max }: { score: number; max: number }) {
  const pct = max > 0 ? Math.min((score / max) * 100, 100) : 0;
  return (
    <div style={{ height: 4, background: C.mist, borderRadius: 2, overflow: "hidden" }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ height: "100%", background: C.lake, borderRadius: 2 }}
      />
    </div>
  );
}

interface AxisBridgeProps {
  moods: PrimaryMood[];
  routingResult: DetermineAxisResult;
  onSelectAxis: (axis: Axis) => void;
  onBack: () => void;
}

export default function AxisBridge({
  moods,
  routingResult,
  onSelectAxis,
  onBack,
}: AxisBridgeProps) {
  const { recommended, scores, isAmbiguous } = routingResult;
  const maxScore = scores[0]?.score ?? 1;

  /* 2차 의도 질문 옵션 (첫 번째 감정 기준, 최대 3개) */
  const intentOptions = moods.length > 0
    ? buildIntentOptions(moods[0]).slice(0, 3)
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* 헤더 */}
      <div style={{ marginBottom: 28 }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: C.moss,
          textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 6 }}>
          오늘의 세션
        </p>
        <h2 style={{ fontFamily: "var(--font-display, serif)",
          fontSize: 20, fontWeight: 700, color: C.deep, lineHeight: 1.4, marginBottom: 8 }}>
          {isAmbiguous
            ? "지금은 어떤 게 더 필요할까요?"
            : "이 세션을 추천해요"}
        </h2>
        <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.6 }}>
          {isAmbiguous
            ? "감정이 여러 방향을 가리키고 있어요. 지금 가장 와닿는 걸 골라보세요."
            : "기록을 바탕으로 가장 도움이 될 것 같은 축을 찾았어요."}
        </p>
      </div>

      {/* 모호하지 않을 때: 추천 카드 단독 표시 */}
      {!isAmbiguous && (
        <motion.div
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelectAxis(recommended)}
          style={{
            padding: "24px 20px", borderRadius: 20,
            border: `2px solid ${C.lake}`,
            background: `rgba(74,122,107,0.05)`,
            cursor: "pointer", marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <span style={{ fontSize: 28 }}>{AXIS_ICONS[recommended]}</span>
            <div>
              <p style={{ fontSize: 10, fontWeight: 600, color: C.lake,
                textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 2 }}>
                추천 세션
              </p>
              <p style={{ fontSize: 16, fontWeight: 700, color: C.deep }}>
                {AXIS_LABELS[recommended]}
              </p>
            </div>
          </div>
          <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.65 }}>
            {AXIS_DESCRIPTIONS[recommended]}
          </p>
          <div style={{ marginTop: 16, display: "flex", alignItems: "center",
            justifyContent: "flex-end", gap: 4 }}>
            <span style={{ fontSize: 12, color: C.lake, fontWeight: 600 }}>시작하기</span>
            <span style={{ fontSize: 14, color: C.lake }}>→</span>
          </div>
        </motion.div>
      )}

      {/* 모호할 때: 2차 의도 질문 카드 */}
      {isAmbiguous && intentOptions.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
          {intentOptions.map((opt, i) => (
            <motion.button
              key={opt.axis}
              type="button"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectAxis(opt.axis)}
              style={{
                display: "flex", alignItems: "center", gap: 14,
                padding: "16px", borderRadius: 14,
                border: `1.5px solid ${C.mist}`, background: "#fff",
                cursor: "pointer", textAlign: "left",
                transition: "border-color 0.2s, background 0.2s",
              }}
            >
              <span style={{ fontSize: 22, flexShrink: 0 }}>
                {AXIS_ICONS[opt.axis]}
              </span>
              <div>
                <p style={{ fontSize: 13, color: C.deep, fontWeight: 500,
                  lineHeight: 1.5, marginBottom: 2 }}>
                  {opt.question}
                </p>
                <p style={{ fontSize: 11, color: C.moss }}>
                  {opt.label}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      )}

      {/* 전체 점수 요약 (항상 하단에 접힌 형태로) */}
      <details style={{ marginBottom: 24 }}>
        <summary style={{ fontSize: 11, color: C.pond, cursor: "pointer",
          listStyle: "none", display: "flex", alignItems: "center", gap: 4,
          userSelect: "none", marginBottom: 0 }}>
          <span>분석 점수 보기</span>
          <span style={{ fontSize: 9 }}>▾</span>
        </summary>
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          {scores.map((s) => (
            <div key={s.axis}>
              <div style={{ display: "flex", justifyContent: "space-between",
                marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: C.deep, fontWeight: 500 }}>
                  {AXIS_ICONS[s.axis]} {s.label}
                </span>
                <span style={{ fontSize: 11, color: C.lake, fontWeight: 600 }}>
                  {s.score.toFixed(1)}점
                </span>
              </div>
              <ScoreBar score={s.score} max={maxScore} />
            </div>
          ))}
        </div>
      </details>

      {/* 다른 축 선택 */}
      <div style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 11, color: C.pond, marginBottom: 10 }}>
          다른 축으로 시작하고 싶다면:
        </p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {scores.map((s) => (
            <button
              key={s.axis}
              type="button"
              onClick={() => onSelectAxis(s.axis)}
              style={{
                padding: "6px 12px", borderRadius: 9999, fontSize: 11,
                border: s.axis === recommended
                  ? `1.5px solid ${C.lake}` : `1.5px solid ${C.mist}`,
                background: s.axis === recommended ? `rgba(74,122,107,0.08)` : "#fff",
                color: s.axis === recommended ? C.lake : C.moss,
                cursor: "pointer", fontWeight: s.axis === recommended ? 600 : 400,
              }}
            >
              {AXIS_ICONS[s.axis]} {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* 뒤로 가기 */}
      <button
        type="button"
        onClick={onBack}
        style={{
          width: "100%", height: 40, borderRadius: 12, border: "none",
          background: "transparent", color: C.pond, fontSize: 13,
          cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3,
        }}
      >
        ← 감정 다시 고르기
      </button>
    </motion.div>
  );
}
