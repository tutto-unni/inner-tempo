import { MOOD_AXIS_ROUTING, AXIS_LABELS } from "@/types/session";
import type { PrimaryMood, MoodEntry } from "@/types/mood";
import type { Axis, SessionEntry } from "@/types/session";
import type { ConditionEntry } from "@/types/condition";

// ============================================
// 상수
// ============================================

const ALL_AXES: Axis[] = [
  "emotion_regulation",
  "thought_reframe",
  "body_mind",
  "self_compassion",
];

/** 축별 가중치 배점 */
const WEIGHT = {
  MOOD_PRIMARY:               3,
  MOOD_SECONDARY:             1,
  CONDITION_STRONG:           2,
  CONDITION_MILD:             1,
  INTENSITY_HIGH:             1.5,
  INTENSITY_LOW:              1,
  HISTORY_UNDERUSED_BONUS:    1.5,
  HISTORY_LAST_SAME_PENALTY: -1,
} as const;

/** 컨디션 판정 임계값 */
const THRESHOLD = {
  SLEEP_DEPRIVED_HOURS: 5,
  HIGH_FATIGUE:         4,
  HIGH_CAFFEINE:        3,
  HIGH_INTENSITY:       7,
  LOW_INTENSITY:        3,
} as const;

// ============================================
// 핵심 함수: determineAxis
// ============================================

export interface AxisScore {
  axis: Axis;
  label: string;
  score: number;
  reasons: string[];
}

export interface DetermineAxisResult {
  recommended: Axis;
  scores: AxisScore[];
  isAmbiguous: boolean;
}

/**
 * 감정·컨디션·최근 기록을 종합해 최적의 축을 결정한다.
 *
 * 점수 산출 4단계:
 *   1) 감정 베이스 점수 (MOOD_AXIS_ROUTING)
 *   2) 컨디션 단순 보정 (수면·피로·카페인 등)
 *   3) 감정+컨디션 복합 시그널 (페르소나별 패턴)
 *   4) 최근 세션 히스토리 가중치 (다양성 유도)
 *   5) 감정 강도 미세 조정
 */
/** 라우팅에서 사용하는 컨디션 입력 타입 — 기존 7개 필드 + 신규 생활 패턴 필드(옵셔널) */
export type ConditionForRouting =
  Pick<ConditionEntry, "sleep_hours" | "sleep_quality" | "caffeine" | "fatigue" | "meal" | "period" | "exercise">
  & Partial<Pick<ConditionEntry, "sunshine" | "screen_time_long" | "social_heavy" | "alone_time" | "sedentary" | "late_night" | "body_discomfort">>;

export function determineAxis(
  moodEntry: Pick<MoodEntry, "primary_moods" | "intensity">,
  condition?: ConditionForRouting | null,
  recentSessions?: Pick<SessionEntry, "axis" | "started_at">[]
): DetermineAxisResult {
  const scoreMap = initScoreMap();

  applyMoodScores(scoreMap, moodEntry);

  if (condition) {
    applyConditionScores(scoreMap, condition);
    applyCompositeSignals(scoreMap, moodEntry, condition);
  }

  if (recentSessions && recentSessions.length > 0) {
    applyHistoryScores(scoreMap, recentSessions);
  }

  applyIntensityScores(scoreMap, moodEntry.intensity);

  return buildResult(scoreMap);
}

// ============================================
// 점수 맵 초기화 · 결과 빌드
// ============================================

interface InternalScore {
  score: number;
  reasons: string[];
}

function initScoreMap(): Map<Axis, InternalScore> {
  const map = new Map<Axis, InternalScore>();
  for (const axis of ALL_AXES) {
    map.set(axis, { score: 0, reasons: [] });
  }
  return map;
}

function addScore(
  map: Map<Axis, InternalScore>,
  axis: Axis,
  delta: number,
  reason: string
) {
  const entry = map.get(axis)!;
  entry.score += delta;
  entry.reasons.push(reason);
}

function buildResult(map: Map<Axis, InternalScore>): DetermineAxisResult {
  const scores: AxisScore[] = ALL_AXES.map((axis) => {
    const { score, reasons } = map.get(axis)!;
    return {
      axis,
      label: AXIS_LABELS[axis],
      score: Math.round(score * 100) / 100,
      reasons,
    };
  }).sort((a, b) => b.score - a.score);

  const isAmbiguous =
    scores.length >= 2 && scores[0].score - scores[1].score <= 1.0;

  return {
    recommended: scores[0].axis,
    scores,
    isAmbiguous,
  };
}

// ============================================
// 1단계: 감정 베이스 점수
// ============================================

function applyMoodScores(
  map: Map<Axis, InternalScore>,
  moodEntry: Pick<MoodEntry, "primary_moods">
) {
  for (const mood of moodEntry.primary_moods) {
    const routing = MOOD_AXIS_ROUTING[mood];
    if (!routing) continue;

    addScore(map, routing.primary, WEIGHT.MOOD_PRIMARY, `감정 "${mood}" 1순위 축`);
    for (const sec of routing.secondary) {
      addScore(map, sec, WEIGHT.MOOD_SECONDARY, `감정 "${mood}" 2순위 축`);
    }
  }
}

// ============================================
// 2단계: 컨디션 단순 보정
// ============================================

type ConditionInput = ConditionForRouting;

function applyConditionScores(map: Map<Axis, InternalScore>, cond: ConditionInput) {
  // 수면 부족
  if (cond.sleep_hours !== null && cond.sleep_hours < THRESHOLD.SLEEP_DEPRIVED_HOURS) {
    addScore(map, "body_mind", WEIGHT.CONDITION_STRONG,
      `수면 부족 (${cond.sleep_hours}h < ${THRESHOLD.SLEEP_DEPRIVED_HOURS}h)`);
  }

  // 수면의 질
  if (cond.sleep_quality === "restless") {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, "수면 질 나쁨 (뒤척임)");
  }

  // 높은 피로도
  if (cond.fatigue !== null && cond.fatigue >= THRESHOLD.HIGH_FATIGUE) {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, `높은 피로도 (${cond.fatigue}/5)`);
    addScore(map, "self_compassion", WEIGHT.CONDITION_MILD, `피로 → 자기돌봄 필요 (${cond.fatigue}/5)`);
  }

  // 카페인 과다
  if (cond.caffeine !== null && cond.caffeine >= THRESHOLD.HIGH_CAFFEINE) {
    addScore(map, "emotion_regulation", WEIGHT.CONDITION_MILD,
      `카페인 과다 (${cond.caffeine}잔) → 각성·긴장 가능성`);
  }

  // 결식
  if (cond.meal === "skipped") {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, "식사 결식 → 신체 상태 점검 필요");
  }

  // 생리 기간
  if (cond.period === true) {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, "생리 기간 → 신체·정서 변동");
    addScore(map, "emotion_regulation", WEIGHT.CONDITION_MILD, "생리 기간 → 정서 민감도 상승");
  }

  // 운동 → body_mind 필요성 감소
  if (cond.exercise === true) {
    addScore(map, "body_mind", -WEIGHT.CONDITION_MILD, "운동 실행 → 신체 축 필요성 감소");
  }

  // 햇빛 봄 → 전반적 컨디션 양호
  if (cond.sunshine === true) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_MILD * 0.5, "햇빛 → 컨디션 양호, 자기이해형 세션 적합");
  }

  // 화면 오래 봄 → 각성·예민 가능성
  if (cond.screen_time_long === true) {
    addScore(map, "emotion_regulation", WEIGHT.CONDITION_MILD, "화면 과다 → 자극 과부하 가능성");
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD * 0.5, "화면 과다 → 신체 긴장");
  }

  // 사람 많이 만남 → 관계 에너지 소진
  if (cond.social_heavy === true) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_MILD, "사회적 과부하 → 자기돌봄 필요");
  }

  // 혼자 시간 → 자기이해 세션 적합
  if (cond.alone_time === true) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_MILD, "혼자 시간 → 자기이해형 세션 적합");
    addScore(map, "thought_reframe", WEIGHT.CONDITION_MILD * 0.5, "혼자 시간 → 생각 정리 가능");
  }

  // 오래 앉아 있음 → 신체 긴장
  if (cond.sedentary === true) {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, "장시간 좌식 → 신체 긴장 축적");
  }

  // 늦게 잠 → 수면 사이클 교란
  if (cond.late_night === true) {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD, "늦은 취침 → 수면 사이클 교란");
  }

  // 몸 불편 → 신체 우선
  if (cond.body_discomfort === true) {
    addScore(map, "body_mind", WEIGHT.CONDITION_STRONG, "신체 불편 → 몸-마음 축 우선");
  }
}

// ============================================
// 3단계: 감정+컨디션 복합 시그널 (페르소나별 패턴)
// ============================================

/**
 * 단일 컨디션 신호보다 감정+컨디션 조합이 더 확실할 때 추가 점수를 준다.
 *
 * 민서형(과열 신경계):  불안/예민 + 수면부족 + 카페인 → body_mind 강화
 * 지훈형(완벽주의):     무기력/복잡 + 높은 피로 → self_compassion 강화
 * 수아형(타인중심):     지침/예민 + 사람많이만남 → self_compassion 강화
 * 현우형(리듬불안정):   담담/보통 + 늦게잠/화면 → body_mind 강화
 * 다은형(자기이해형):   괜찮음/편안 + 혼자시간/햇빛 → self_compassion 강화
 */
function applyCompositeSignals(
  map: Map<Axis, InternalScore>,
  moodEntry: Pick<MoodEntry, "primary_moods" | "intensity">,
  cond: ConditionInput
) {
  const moods = moodEntry.primary_moods;
  const hasAny = (targets: PrimaryMood[]) =>
    moods.some((m) => targets.includes(m));

  const isHighIntensity = moodEntry.intensity >= THRESHOLD.HIGH_INTENSITY;
  const isSleepDeprived =
    cond.sleep_hours !== null && cond.sleep_hours < THRESHOLD.SLEEP_DEPRIVED_HOURS;
  const isHighCaffeine =
    cond.caffeine !== null && cond.caffeine >= THRESHOLD.HIGH_CAFFEINE;
  const isHighFatigue =
    cond.fatigue !== null && cond.fatigue >= THRESHOLD.HIGH_FATIGUE;

  // ── 민서형: 과열 신경계 ──
  // 불안/예민 + (수면부족 OR 카페인 과다) → 몸-마음 먼저
  if (hasAny(["anxious", "irritated"]) && (isSleepDeprived || isHighCaffeine)) {
    addScore(map, "body_mind", WEIGHT.CONDITION_STRONG,
      "과열 신경계 패턴 — 불안/예민 + 수면·카페인 신호");
  }

  // ── 지훈형: 고기능 완벽주의 ──
  // 무기력/슬픔/복잡 + 높은 피로 + 고강도 → self_compassion 강화
  if (hasAny(["low", "sad", "complex", "exhausted"]) && isHighFatigue && isHighIntensity) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_STRONG,
      "완벽주의 소진 패턴 — 무기력/복잡 + 고피로 + 고강도");
  }

  // ── 수아형: 타인 중심 소진 ──
  // 지침/예민 + 사람 많이 만남 → self_compassion 강화
  if (hasAny(["exhausted", "irritated", "flat"]) && cond.social_heavy === true) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_STRONG,
      "타인 중심 소진 패턴 — 지침/예민 + 사회적 과부하");
  }

  // ── 현우형: 리듬 불안정 ──
  // 보통/담담 + (늦게잠 OR 화면 오래) → body_mind 강화
  if (hasAny(["normal", "flat", "complex"]) && (cond.late_night === true || cond.screen_time_long === true)) {
    addScore(map, "body_mind", WEIGHT.CONDITION_MILD,
      "리듬 불안정 패턴 — 중립 감정 + 생활 리듬 교란");
    addScore(map, "thought_reframe", WEIGHT.CONDITION_MILD * 0.5,
      "리듬 불안정 → 패턴 인식 세션");
  }

  // ── 다은형: 안정적 자기이해 ──
  // 긍정 감정 + (혼자 시간 OR 햇빛) → self_compassion 강화
  if (hasAny(["okay", "peaceful", "satisfied", "happy"]) &&
      (cond.alone_time === true || cond.sunshine === true)) {
    addScore(map, "self_compassion", WEIGHT.CONDITION_MILD,
      "자기이해형 세션 — 긍정 감정 + 좋은 컨디션");
  }

  // ── 공통: 신체 불편 최우선 ──
  if (cond.body_discomfort === true && isHighIntensity) {
    addScore(map, "body_mind", WEIGHT.CONDITION_STRONG,
      "신체 불편 + 고강도 → 몸-마음 최우선");
  }
}

// ============================================
// 4단계: 최근 세션 히스토리 가중치
// ============================================

function applyHistoryScores(
  map: Map<Axis, InternalScore>,
  recentSessions: Pick<SessionEntry, "axis" | "started_at">[]
) {
  const sorted = [...recentSessions].sort(
    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
  );

  // 직전 세션과 같은 축이면 감점 (다양성 유도)
  if (sorted.length > 0) {
    const lastAxis = sorted[0].axis;
    addScore(map, lastAxis, WEIGHT.HISTORY_LAST_SAME_PENALTY,
      `직전 세션과 동일 축 감점 (${AXIS_LABELS[lastAxis]})`);
  }

  // 최근 7회 세션에서 사용 빈도가 낮은 축에 보너스
  const window = sorted.slice(0, 7);
  const usageCount = new Map<Axis, number>();
  for (const axis of ALL_AXES) usageCount.set(axis, 0);
  for (const s of window) {
    usageCount.set(s.axis, (usageCount.get(s.axis) ?? 0) + 1);
  }

  if (window.length >= 3) {
    const maxUsed = Math.max(...usageCount.values());
    for (const [axis, count] of usageCount) {
      if (count === 0) {
        addScore(map, axis, WEIGHT.HISTORY_UNDERUSED_BONUS,
          `최근 ${window.length}회 세션에서 미사용 → 탐색 보너스`);
      } else if (maxUsed > 0 && count < maxUsed / 2) {
        addScore(map, axis, WEIGHT.HISTORY_UNDERUSED_BONUS * 0.5,
          `최근 ${window.length}회 중 ${count}회만 사용 → 소폭 보너스`);
      }
    }
  }
}

// ============================================
// 5단계: 감정 강도에 따른 미세 조정
// ============================================

function applyIntensityScores(map: Map<Axis, InternalScore>, intensity: number) {
  if (intensity >= THRESHOLD.HIGH_INTENSITY) {
    addScore(map, "emotion_regulation", WEIGHT.INTENSITY_HIGH,
      `높은 감정 강도 (${intensity}/10) → 즉각 정서 조절`);
  }

  if (intensity <= THRESHOLD.LOW_INTENSITY) {
    addScore(map, "self_compassion", WEIGHT.INTENSITY_LOW,
      `낮은 감정 강도 (${intensity}/10) → 자기 돌봄·주도성 연습`);
  }
}

// ============================================
// 기존 유틸 함수 (하위 호환)
// ============================================

export function getPrimaryAxis(mood: PrimaryMood): Axis {
  return MOOD_AXIS_ROUTING[mood].primary;
}

export function getAxisCandidates(mood: PrimaryMood): Axis[] {
  const { primary, secondary } = MOOD_AXIS_ROUTING[mood];
  return [primary, ...secondary];
}

/**
 * 2차 의도 선택지 — 사용자 언어로 축을 제시한다.
 * "6살의 나", "자기연민" 같은 오글거리는 표현 없이 현실적으로.
 */
const INTENT_QUESTIONS: Record<Axis, string> = {
  emotion_regulation: "지금 마음을 조금 가라앉히고 싶어요",
  thought_reframe:    "머릿속 생각을 짧게 정리하고 싶어요",
  body_mind:          "몸이 먼저 힘든 것 같아요",
  self_compassion:    "오늘의 나를 조금 더 이해하고 싶어요",
};

export function buildIntentOptions(mood: PrimaryMood) {
  return getAxisCandidates(mood).map((axis) => ({
    axis,
    label: AXIS_LABELS[axis],
    question: INTENT_QUESTIONS[axis],
  }));
}
