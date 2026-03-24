import type { PrimaryMood } from "./mood";

/** 4대 핵심 축 */
export type Axis =
  | "emotion_regulation"
  | "thought_reframe"
  | "body_mind"
  | "self_compassion";

/** 축 한글 라벨 — 사용자에게 노출되는 이름 */
export const AXIS_LABELS: Record<Axis, string> = {
  emotion_regulation: "정서 인식·조절",
  thought_reframe:    "생각과 해석",
  body_mind:          "몸-마음 안정",
  self_compassion:    "오늘의 나 정리하기",
} as const;

/** 축별 아이콘 */
export const AXIS_ICONS: Record<Axis, string> = {
  emotion_regulation: "💧",
  thought_reframe:    "💭",
  body_mind:          "🌿",
  self_compassion:    "🤲",
} as const;

/**
 * 감정 → 축 라우팅 매핑
 * 1순위: 감정 선택 시 기본 라우팅되는 축
 * 2순위: 컨디션·강도에 따른 보정 또는 2차 선택지로 제시하는 축
 */
export const MOOD_AXIS_ROUTING: Record<
  PrimaryMood,
  { primary: Axis; secondary: Axis[] }
> = {
  // ── 고강도 부정 감정 ──
  anxious: {
    primary: "emotion_regulation",
    secondary: ["body_mind", "thought_reframe"],
  },
  low: {
    primary: "self_compassion",
    secondary: ["thought_reframe", "body_mind"],
  },
  sad: {
    primary: "self_compassion",
    secondary: ["emotion_regulation", "body_mind"],
  },
  irritated: {
    primary: "emotion_regulation",
    secondary: ["body_mind", "self_compassion"],
  },
  exhausted: {
    primary: "body_mind",
    secondary: ["self_compassion", "emotion_regulation"],
  },
  complex: {
    primary: "thought_reframe",
    secondary: ["emotion_regulation", "self_compassion"],
  },
  // ── 중립 감정 ──
  flat: {
    primary: "self_compassion",
    secondary: ["thought_reframe"],
  },
  normal: {
    primary: "self_compassion",
    secondary: ["thought_reframe"],
  },
  // ── 긍정 감정 ──
  okay: {
    primary: "self_compassion",
    secondary: ["thought_reframe"],
  },
  peaceful: {
    primary: "self_compassion",
    secondary: ["body_mind"],
  },
  satisfied: {
    primary: "self_compassion",
    secondary: ["thought_reframe"],
  },
  happy: {
    primary: "self_compassion",
    secondary: ["emotion_regulation"],
  },
} as const;

/** 세션 스텝 하나의 구조 */
export interface SessionStep {
  step_number: number;
  content_type: "text" | "input" | "slider" | "breathing" | "selection";
  question: string;
  description?: string;
  placeholder?: string;
}

/** AI 가이드 세션 기록 (DB 행 대응) */
export interface SessionEntry {
  id: string;
  user_id: string;
  mood_entry_id: string;
  axis: Axis;
  started_at: string;
  completed_at: string | null;
  is_completed: boolean;
  intensity_before: number;
  intensity_after: number | null;
  responses: SessionStepResponseJson[];
  created_at: string;
}

/** AI 응답 직렬화 구조 */
export interface SessionStepResponseJson {
  turn: number;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}
