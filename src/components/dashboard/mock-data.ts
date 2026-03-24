/**
 * 대시보드 UI 확인용 Mock 데이터
 * 실제 연동 시 Supabase 쿼리 결과로 교체
 */

/** Still Water 팔레트 & 감정 시맨틱 컬러 */
export const COLORS = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
  anxious: "#F0C5A8",
  anxiousText: "#A05A2C",
  burnout: "#E8A5A5",
  burnoutText: "#8B3A3A",
  low: "#C4BDE0",
  lowText: "#5B4F8A",
  sensitive: "#E8CF8A",
  sensitiveText: "#8A6B1F",
  okay: "#7BA396",
  okayText: "#2D4A40",
  happy: "#A8C5E2",
  happyText: "#2A5478",
  condSleep: "#8B9FBF",
  condCaffeine: "#A68B6B",
} as const;

/** 최근 7일 감정 흐름 Mock */
export interface MoodFlowPoint {
  date: string;
  label: string;
  anxious: number;
  low: number;
  okay: number;
  sensitive: number;
}

export const MOOD_FLOW_DATA: MoodFlowPoint[] = [
  { date: "03-12", label: "수", anxious: 7, low: 3, okay: 4, sensitive: 5 },
  { date: "03-13", label: "목", anxious: 5, low: 4, okay: 6, sensitive: 3 },
  { date: "03-14", label: "금", anxious: 8, low: 5, okay: 3, sensitive: 6 },
  { date: "03-15", label: "토", anxious: 3, low: 3, okay: 7, sensitive: 2 },
  { date: "03-16", label: "일", anxious: 2, low: 2, okay: 8, sensitive: 1 },
  { date: "03-17", label: "월", anxious: 6, low: 6, okay: 5, sensitive: 4 },
  { date: "03-18", label: "화", anxious: 4, low: 5, okay: 6, sensitive: 3 },
];

/** 감정 빈도 Mock (Donut Chart) */
export interface MoodFrequencyItem {
  name: string;
  value: number;
  color: string;
  textColor: string;
}

export const MOOD_FREQUENCY_DATA: MoodFrequencyItem[] = [
  { name: "불안", value: 4, color: COLORS.anxious, textColor: COLORS.anxiousText },
  { name: "무기력", value: 3, color: COLORS.low, textColor: COLORS.lowText },
  { name: "예민", value: 2, color: COLORS.sensitive, textColor: COLORS.sensitiveText },
  { name: "번아웃", value: 1, color: COLORS.burnout, textColor: COLORS.burnoutText },
  { name: "괜찮음", value: 4, color: COLORS.okay, textColor: COLORS.okayText },
  { name: "설렘", value: 1, color: COLORS.happy, textColor: COLORS.happyText },
];

/** 감정 × 컨디션 상관관계 Mock */
export interface ConditionOverlayPoint {
  date: string;
  label: string;
  sleepHours: number;
  moodIntensity: number;
  caffeine: number;
}

export const CONDITION_OVERLAY_DATA: ConditionOverlayPoint[] = [
  { date: "03-12", label: "수", sleepHours: 4.5, moodIntensity: 7, caffeine: 4 },
  { date: "03-13", label: "목", sleepHours: 7.0, moodIntensity: 4, caffeine: 2 },
  { date: "03-14", label: "금", sleepHours: 3.5, moodIntensity: 8, caffeine: 5 },
  { date: "03-15", label: "토", sleepHours: 8.5, moodIntensity: 2, caffeine: 1 },
  { date: "03-16", label: "일", sleepHours: 9.0, moodIntensity: 2, caffeine: 0 },
  { date: "03-17", label: "월", sleepHours: 5.0, moodIntensity: 6, caffeine: 3 },
  { date: "03-18", label: "화", sleepHours: 6.5, moodIntensity: 4, caffeine: 2 },
];

/** 요일×시간대 히트맵 Mock */
export interface HeatmapCell {
  hour: string;
  day: string;
  value: number;
  mood: string;
}

const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const HOURS = ["06", "09", "12", "15", "18", "21"];

/** 시드 기반 의사난수 (재현 가능하게) */
function seededValue(d: number, h: number): number {
  const seed = (d * 7 + h * 3) % 11;
  const base = [0, 2, 1, 3, 5, 4, 7, 3, 6, 2, 4][seed];
  return base;
}

export const HEATMAP_DATA: HeatmapCell[] = HOURS.flatMap((hour, hi) =>
  DAYS.map((day, di) => {
    const value = seededValue(di, hi);
    const mood =
      value <= 1 ? "okay" :
      value <= 3 ? "sensitive" :
      value <= 5 ? "anxious" :
      "burnout";
    return { hour, day, value, mood };
  })
);

/** AI 주간 인사이트 Mock */
export const AI_INSIGHTS = [
  {
    id: 1,
    text: "이번 주 불안이 높았던 3일 모두 수면 시간이 5시간 이하였어요. 몸이 보내는 신호일 수 있어요.",
  },
  {
    id: 2,
    text: "카페인 섭취가 3잔 이상인 날, 예민함 빈도가 2배 높게 나타났어요.",
  },
  {
    id: 3,
    text: "주말에는 감정 강도가 평일 대비 평균 3점 낮았어요. 쉬는 것이 몸과 마음 모두에 효과를 주고 있어요.",
  },
];

/** 변화 추적 Mock */
export const CHANGE_STATS = {
  okayRatioChange: 15,
  burnoutChange: -22,
  averageIntensityChange: -1.2,
  sessionCompletedThisWeek: 4,
};
