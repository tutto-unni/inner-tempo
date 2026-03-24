/** 수면의 질 */
export type SleepQuality = "good" | "moderate" | "restless";

export const SLEEP_QUALITY_LABELS: Record<SleepQuality, string> = {
  good:     "잘 잠",
  moderate: "보통",
  restless: "뒤척임",
} as const;

/** 식사 상태 */
export type MealStatus = "well" | "light" | "skipped";

export const MEAL_STATUS_LABELS: Record<MealStatus, string> = {
  well:    "잘 먹음",
  light:   "대충",
  skipped: "거의 못 먹음",
} as const;

/** 컨디션 기록 (DB 행 대응) */
export interface ConditionEntry {
  id: string;
  user_id: string;
  mood_entry_id: string | null;
  recorded_at: string;
  sleep_hours: number | null;
  sleep_quality: SleepQuality | null;
  caffeine: number | null;
  alcohol: number | null;
  meal: MealStatus | null;
  fatigue: number | null;
  period: boolean | null;
  exercise: boolean | null;
  // 생활 패턴 기타 항목
  sunshine: boolean | null;
  screen_time_long: boolean | null;
  social_heavy: boolean | null;
  alone_time: boolean | null;
  sedentary: boolean | null;
  late_night: boolean | null;
  body_discomfort: boolean | null;
  created_at: string;
  updated_at: string;
}

/** 컨디션 기록 생성 페이로드 */
export interface ConditionEntryInsert {
  mood_entry_id?: string;
  sleep_hours?: number;
  sleep_quality?: SleepQuality;
  caffeine?: number;
  alcohol?: number;
  meal?: MealStatus;
  fatigue?: number;
  period?: boolean;
  exercise?: boolean;
  sunshine?: boolean;
  screen_time_long?: boolean;
  social_heavy?: boolean;
  alone_time?: boolean;
  sedentary?: boolean;
  late_night?: boolean;
  body_discomfort?: boolean;
}

/** 컨디션 요인 키 */
export type ConditionFactor =
  | "sleep"
  | "caffeine"
  | "alcohol"
  | "period"
  | "meal"
  | "exercise";

/** 컨디션 요인별 컬러 CSS 변수 키 */
export const CONDITION_COLOR_KEYS: Record<ConditionFactor, string> = {
  sleep:    "--cond-sleep",
  caffeine: "--cond-caffeine",
  alcohol:  "--cond-alcohol",
  period:   "--cond-period",
  meal:     "--cond-meal",
  exercise: "--cond-exercise",
} as const;
