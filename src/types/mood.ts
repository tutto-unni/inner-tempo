/** 1차 감정 선택지 — DB primary_mood ENUM과 동일 */
export type PrimaryMood =
  // 고강도 부정
  | "anxious"    // 불안해요
  | "low"        // 무기력해요
  | "sad"        // 슬퍼요
  | "irritated"  // 예민해요
  | "exhausted"  // 지쳤어요
  | "complex"    // 복잡해요
  // 중립
  | "flat"       // 담담해요
  | "normal"     // 보통이에요
  // 긍정
  | "okay"       // 괜찮아요
  | "peaceful"   // 편안해요
  | "satisfied"  // 만족해요
  | "happy";     // 설레요

/** 감정 한글 라벨 매핑 */
export const MOOD_LABELS: Record<PrimaryMood, string> = {
  anxious:   "불안해요",
  low:       "무기력해요",
  sad:       "슬퍼요",
  irritated: "예민해요",
  exhausted: "지쳤어요",
  complex:   "복잡해요",
  flat:      "담담해요",
  normal:    "보통이에요",
  okay:      "괜찮아요",
  peaceful:  "편안해요",
  satisfied: "만족해요",
  happy:     "설레요",
} as const;

/** 감정별 이모지 매핑 */
export const MOOD_EMOJIS: Record<PrimaryMood, string> = {
  anxious:   "😰",
  low:       "😶",
  sad:       "😢",
  irritated: "😤",
  exhausted: "😮‍💨",
  complex:   "🌀",
  flat:      "😑",
  normal:    "😐",
  okay:      "🙂",
  peaceful:  "😌",
  satisfied: "☺️",
  happy:     "✨",
} as const;

/** 감정별 시맨틱 컬러 CSS 변수 키 */
export const MOOD_COLOR_KEYS: Record<
  PrimaryMood,
  { base: string; bg: string; text: string }
> = {
  anxious:   { base: "--mood-anxious",   bg: "--mood-anxious-bg",   text: "--mood-anxious-text" },
  low:       { base: "--mood-low",       bg: "--mood-low-bg",       text: "--mood-low-text" },
  sad:       { base: "--mood-low",       bg: "--mood-low-bg",       text: "--mood-low-text" },
  irritated: { base: "--mood-burnout",   bg: "--mood-burnout-bg",   text: "--mood-burnout-text" },
  exhausted: { base: "--mood-sensitive", bg: "--mood-sensitive-bg", text: "--mood-sensitive-text" },
  complex:   { base: "--mood-anxious",   bg: "--mood-anxious-bg",   text: "--mood-anxious-text" },
  flat:      { base: "--mood-low",       bg: "--mood-low-bg",       text: "--mood-low-text" },
  normal:    { base: "--mood-okay",      bg: "--mood-okay-bg",      text: "--mood-okay-text" },
  okay:      { base: "--mood-okay",      bg: "--mood-okay-bg",      text: "--mood-okay-text" },
  peaceful:  { base: "--mood-happy",     bg: "--mood-happy-bg",     text: "--mood-happy-text" },
  satisfied: { base: "--mood-happy",     bg: "--mood-happy-bg",     text: "--mood-happy-text" },
  happy:     { base: "--mood-happy",     bg: "--mood-happy-bg",     text: "--mood-happy-text" },
} as const;

/** 감정 강도 (0-10) */
export type MoodIntensity = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** 감정 기록 엔트리 (DB 행 대응) */
export interface MoodEntry {
  id: string;
  user_id: string;
  recorded_at: string;
  primary_moods: PrimaryMood[];
  intensity: number;
  journal: string | null;
  created_at: string;
  updated_at: string;
}

/** 감정 기록 생성 시 전달하는 페이로드 */
export interface MoodEntryInsert {
  primary_moods: PrimaryMood[];
  intensity: number;
  journal?: string;
}
