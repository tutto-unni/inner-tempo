"use client";

import { motion } from "framer-motion";
import type { PrimaryMood } from "@/types/mood";
import { MOOD_LABELS, MOOD_EMOJIS } from "@/types/mood";

/** 디자인 가이드 감정 시맨틱 컬러 */
const MOOD_COLORS: Record<
  PrimaryMood,
  { base: string; bg: string; text: string; ringSelected: string }
> = {
  // 부정 고강도
  anxious:   { base: "#F0C5A8", bg: "#FFF4EC", text: "#A05A2C", ringSelected: "#F0C5A8" },
  low:       { base: "#C4BDE0", bg: "#F2F0F8", text: "#5B4F8A", ringSelected: "#C4BDE0" },
  sad:       { base: "#A8C0D6", bg: "#EEF4FA", text: "#3A5A78", ringSelected: "#A8C0D6" },
  irritated: { base: "#E8A5A5", bg: "#FFF0F0", text: "#8B3A3A", ringSelected: "#E8A5A5" },
  exhausted: { base: "#E8CF8A", bg: "#FFF8EB", text: "#8A6B1F", ringSelected: "#E8CF8A" },
  complex:   { base: "#D4BDE0", bg: "#F5F0F8", text: "#6B4F8A", ringSelected: "#D4BDE0" },
  // 중립
  flat:      { base: "#B8C8C4", bg: "#EEF3F1", text: "#4A6459", ringSelected: "#B8C8C4" },
  normal:    { base: "#B5CFC5", bg: "#EEF5F2", text: "#3D5A50", ringSelected: "#B5CFC5" },
  // 긍정
  okay:      { base: "#7BA396", bg: "#EDFAF2", text: "#2D4A40", ringSelected: "#7BA396" },
  peaceful:  { base: "#A8D4C8", bg: "#EAF7F4", text: "#2A5048", ringSelected: "#A8D4C8" },
  satisfied: { base: "#8FC4B8", bg: "#E8F5F2", text: "#2D4A40", ringSelected: "#8FC4B8" },
  happy:     { base: "#A8C5E2", bg: "#EDF5FC", text: "#2A5478", ringSelected: "#A8C5E2" },
};

interface MoodButtonProps {
  mood: PrimaryMood;
  selected: boolean;
  onToggle: (mood: PrimaryMood) => void;
}

export default function MoodButton({ mood, selected, onToggle }: MoodButtonProps) {
  const c = MOOD_COLORS[mood];

  return (
    <motion.button
      type="button"
      onClick={() => onToggle(mood)}
      /* 탭 시 살짝 눌리는 피드백 */
      whileTap={{ scale: 0.93 }}
      /* hover 시 미세 확대 */
      whileHover={{ scale: 1.03 }}
      /* 선택 상태 전환 애니메이션 */
      animate={
        selected
          ? { y: -2, boxShadow: `0 6px 20px ${c.base}55` }
          : { y: 0, boxShadow: "0 1px 4px rgba(45,74,64,0.06)" }
      }
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        padding: "14px 8px",
        borderRadius: 12,
        border: selected ? `2px solid ${c.base}` : "1.5px solid #E0EBE7",
        background: selected ? c.bg : "#fff",
        cursor: "pointer",
        outline: "none",
        transition: "background 0.2s, border-color 0.2s",
        minHeight: 86,
      }}
      aria-pressed={selected}
      aria-label={MOOD_LABELS[mood]}
    >
      {/* 선택 표시 뱃지 */}
      {selected && (
        <motion.span
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
          style={{
            position: "absolute",
            top: 6,
            right: 6,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: c.base,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 9,
            color: "#fff",
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          ✓
        </motion.span>
      )}

      <span style={{ fontSize: 26, lineHeight: 1 }}>
        {MOOD_EMOJIS[mood]}
      </span>
      <span
        style={{
          fontSize: 12,
          fontWeight: selected ? 600 : 400,
          color: selected ? c.text : "#2D4A40",
          letterSpacing: "-0.01em",
          lineHeight: 1.2,
        }}
      >
        {MOOD_LABELS[mood]}
      </span>
    </motion.button>
  );
}
