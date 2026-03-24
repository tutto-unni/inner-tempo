import { createServerSupabaseClient } from "@/lib/supabase-server";
import type { InsightCategory } from "@/types/insight";
import type { PrimaryMood } from "@/types/mood";

// ============================================
// 타입
// ============================================

/** 추천 카테고리와 그 근거 */
export interface CategoryRecommendation {
  category: InsightCategory;
  score: number;        // 높을수록 강하게 추천
  reason: string;       // UI 툴팁 또는 로그용
}

/** 추천 로직에 사용하는 최근 감정 집계 */
interface MoodSummary {
  mood: PrimaryMood;
  maxIntensity: number;   // 최근 3일 최고 강도
  avgIntensity: number;   // 최근 3일 평균 강도
  count: number;          // 기록 횟수
}

// ============================================
// 규칙 테이블 (감정 → 추천 카테고리)
// ============================================

/**
 * 감정별 추천 규칙.
 * intensityThreshold 이상이면 해당 카테고리에 score 점수를 부여.
 */
const MOOD_RULES: Array<{
  moods: PrimaryMood[];
  intensityThreshold: number;
  recommendations: Array<{ category: InsightCategory; score: number; reason: string }>;
}> = [
  {
    // 불안·예민이 강하면 → 정서 조절
    moods: ["anxious", "irritated"],
    intensityThreshold: 7,
    recommendations: [
      { category: "정서 인식·조절", score: 10, reason: "최근 불안·예민 강도가 높아요" },
    ],
  },
  {
    // 복잡해요가 강하면 → 생각 재구성
    moods: ["complex"],
    intensityThreshold: 5,
    recommendations: [
      { category: "생각과 해석", score: 9, reason: "생각이 복잡하게 얽힌 날이 있었어요" },
    ],
  },
  {
    // 불안이 중간 강도 이상이면 → 생각 재구성도 도움
    moods: ["anxious"],
    intensityThreshold: 5,
    recommendations: [
      { category: "생각과 해석", score: 6, reason: "불안을 키우는 생각 패턴을 살펴볼 때에요" },
    ],
  },
  {
    // 무기력·슬픔·지침이 강하면 → 회복과 쉼, 몸과 마음
    moods: ["exhausted", "low", "sad"],
    intensityThreshold: 7,
    recommendations: [
      { category: "회복과 쉼",  score: 10, reason: "최근 피로·무기력이 높아요" },
      { category: "몸과 마음",  score: 7,  reason: "몸의 신호를 함께 살펴봐요" },
    ],
  },
  {
    // 무기력·슬픔이 지속되면 → 자기관계 우선
    moods: ["low", "sad"],
    intensityThreshold: 5,
    recommendations: [
      { category: "자기관계·자기연민", score: 9, reason: "무기력하거나 슬플 때 나를 조금 더 이해해봐요" },
    ],
  },
  {
    // 담담·보통 → 자기이해형 콘텐츠
    moods: ["flat", "normal"],
    intensityThreshold: 1,
    recommendations: [
      { category: "자기관계·자기연민", score: 6, reason: "잔잔한 날에도 나를 돌아보기 좋아요" },
    ],
  },
  {
    // 지침+예민 지속 → 관계·경계 점검
    moods: ["exhausted", "irritated"],
    intensityThreshold: 6,
    recommendations: [
      { category: "관계와 경계", score: 5, reason: "에너지를 소진시키는 관계 패턴을 살펴볼 때예요" },
    ],
  },
  {
    // 긍정 감정 → 회복 아카이브
    moods: ["okay", "peaceful", "satisfied", "happy"],
    intensityThreshold: 1,
    recommendations: [
      { category: "회복과 쉼", score: 4, reason: "좋은 날의 패턴도 기록해두면 나중에 도움이 돼요" },
    ],
  },
];

// ============================================
// 메인 함수
// ============================================

/**
 * 최근 3일 mood_entries를 분석해 추천 카테고리 목록을 반환한다.
 * 인증 실패 또는 데이터 없는 경우 빈 배열 반환 (그레이스풀 폴백).
 */
export async function getRecommendedCategories(): Promise<InsightCategory[]> {
  try {
    const supabase = await createServerSupabaseClient();

    // 인증된 사용자만 — 익명 생성 없이 현재 세션만 확인
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return [];

    // 최근 3일 기록 조회
    const since = new Date();
    since.setDate(since.getDate() - 3);

    const { data: entries, error } = await supabase
      .from("mood_entries")
      .select("primary_moods, intensity, recorded_at")
      .eq("user_id", user.id)
      .gte("recorded_at", since.toISOString())
      .order("recorded_at", { ascending: false });

    if (error || !entries || entries.length === 0) return [];

    // ── 감정별 집계 ──────────────────────────────────────
    const moodMap = new Map<PrimaryMood, { intensities: number[] }>();

    for (const entry of entries) {
      for (const mood of entry.primary_moods as PrimaryMood[]) {
        const existing = moodMap.get(mood) ?? { intensities: [] };
        existing.intensities.push(entry.intensity);
        moodMap.set(mood, existing);
      }
    }

    const summaries: MoodSummary[] = Array.from(moodMap.entries()).map(
      ([mood, { intensities }]) => ({
        mood,
        maxIntensity: Math.max(...intensities),
        avgIntensity:
          intensities.reduce((a, b) => a + b, 0) / intensities.length,
        count: intensities.length,
      })
    );

    // ── 규칙 적용 → 카테고리 점수 산출 ─────────────────
    const scoreMap = new Map<InsightCategory, number>();
    const reasonMap = new Map<InsightCategory, string>();

    for (const summary of summaries) {
      for (const rule of MOOD_RULES) {
        if (
          rule.moods.includes(summary.mood) &&
          summary.maxIntensity >= rule.intensityThreshold
        ) {
          for (const rec of rule.recommendations) {
            const current = scoreMap.get(rec.category) ?? 0;
            scoreMap.set(rec.category, current + rec.score);
            if (!reasonMap.has(rec.category)) {
              reasonMap.set(rec.category, rec.reason);
            }
          }
        }
      }
    }

    if (scoreMap.size === 0) return [];

    // ── 점수 기준 내림차순 정렬, 상위 3개 카테고리 반환 ──
    return Array.from(scoreMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([category]) => category);
  } catch {
    // 추천 실패는 조용히 처리 — 페이지 자체가 깨지면 안 됨
    return [];
  }
}
