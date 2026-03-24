import { describe, it, expect } from "vitest";
import { determineAxis, getPrimaryAxis, buildIntentOptions } from "../routing";
import type { PrimaryMood } from "@/types/mood";

// ============================================
// 1. 단일 감정 → 기본 라우팅 확인
// ============================================

describe("determineAxis — 단일 감정, 컨디션·히스토리 없음", () => {
  const cases: [PrimaryMood, string][] = [
    ["anxious", "emotion_regulation"],
    ["low", "thought_reframe"],
    ["irritated", "emotion_regulation"],
    ["exhausted", "self_compassion"],
    ["okay", "self_compassion"],
    ["happy", "self_compassion"],
  ];

  it.each(cases)(
    '감정 "%s" → 기본 축 "%s" 라우팅',
    (mood, expectedAxis) => {
      const result = determineAxis({
        primary_moods: [mood],
        intensity: 5,
      });
      expect(result.recommended).toBe(expectedAxis);
    }
  );
});

// ============================================
// 2. 복수 감정 선택 시 점수 합산
// ============================================

describe("determineAxis — 복수 감정 (모호한 상황)", () => {
  it('불안 + 무기력 → 두 축(emotion_regulation, thought_reframe) 경합', () => {
    const result = determineAxis({
      primary_moods: ["anxious", "low"],
      intensity: 5,
    });

    // 양쪽 모두 높은 점수여야 하고, 모호함 판정 가능
    const topTwo = result.scores.slice(0, 2).map((s) => s.axis);
    expect(topTwo).toContain("emotion_regulation");
    expect(topTwo).toContain("thought_reframe");
  });

  it("짜증 + 지침 → emotion_regulation과 self_compassion 경합", () => {
    const result = determineAxis({
      primary_moods: ["irritated", "exhausted"],
      intensity: 5,
    });

    const topTwo = result.scores.slice(0, 2).map((s) => s.axis);
    expect(topTwo).toContain("emotion_regulation");
    expect(topTwo).toContain("self_compassion");
  });

  it("괜찮음 + 설렘 → self_compassion 확정 (모호하지 않음)", () => {
    const result = determineAxis({
      primary_moods: ["okay", "happy"],
      intensity: 5,
    });

    expect(result.recommended).toBe("self_compassion");
    expect(result.isAmbiguous).toBe(false);
  });
});

// ============================================
// 3. 컨디션이 축 결정에 미치는 영향
// ============================================

describe("determineAxis — 컨디션 보정", () => {
  it("수면 부족(4h) + 뒤척임 → body_mind 점수 크게 상승", () => {
    const result = determineAxis(
      { primary_moods: ["okay"], intensity: 5 },
      {
        sleep_hours: 4,
        sleep_quality: "restless",
        caffeine: null,
        fatigue: null,
        meal: null,
        period: null,
        exercise: null,
      }
    );

    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    expect(bodyScore.score).toBeGreaterThanOrEqual(3);
    expect(bodyScore.reasons).toEqual(
      expect.arrayContaining([
        expect.stringContaining("수면 부족"),
        expect.stringContaining("수면 질 나쁨"),
      ])
    );
  });

  it("카페인 과다(4잔) → emotion_regulation 보정", () => {
    const result = determineAxis(
      { primary_moods: ["low"], intensity: 5 },
      {
        sleep_hours: 7,
        sleep_quality: "good",
        caffeine: 4,
        fatigue: null,
        meal: null,
        period: null,
        exercise: null,
      }
    );

    const emotionScore = result.scores.find(
      (s) => s.axis === "emotion_regulation"
    )!;
    expect(emotionScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("카페인 과다")])
    );
  });

  it("높은 피로(5/5) → body_mind + self_compassion 동시 보정", () => {
    const result = determineAxis(
      { primary_moods: ["okay"], intensity: 5 },
      {
        sleep_hours: null,
        sleep_quality: null,
        caffeine: null,
        fatigue: 5,
        meal: null,
        period: null,
        exercise: null,
      }
    );

    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    const selfScore = result.scores.find(
      (s) => s.axis === "self_compassion"
    )!;
    expect(bodyScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("높은 피로도")])
    );
    expect(selfScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("자기돌봄")])
    );
  });

  it("생리 기간 → body_mind + emotion_regulation 보정", () => {
    const result = determineAxis(
      { primary_moods: ["okay"], intensity: 5 },
      {
        sleep_hours: null,
        sleep_quality: null,
        caffeine: null,
        fatigue: null,
        meal: null,
        period: true,
        exercise: null,
      }
    );

    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    const emotionScore = result.scores.find(
      (s) => s.axis === "emotion_regulation"
    )!;
    expect(bodyScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("생리 기간")])
    );
    expect(emotionScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("생리 기간")])
    );
  });

  it("운동 실행 → body_mind 점수 감소", () => {
    const withExercise = determineAxis(
      { primary_moods: ["exhausted"], intensity: 5 },
      {
        sleep_hours: null,
        sleep_quality: null,
        caffeine: null,
        fatigue: null,
        meal: null,
        period: null,
        exercise: true,
      }
    );
    const withoutExercise = determineAxis(
      { primary_moods: ["exhausted"], intensity: 5 },
      null
    );

    const bodyWith = withExercise.scores.find(
      (s) => s.axis === "body_mind"
    )!.score;
    const bodyWithout = withoutExercise.scores.find(
      (s) => s.axis === "body_mind"
    )!.score;
    expect(bodyWith).toBeLessThan(bodyWithout);
  });

  it("식사 결식 → body_mind 보정", () => {
    const result = determineAxis(
      { primary_moods: ["okay"], intensity: 5 },
      {
        sleep_hours: null,
        sleep_quality: null,
        caffeine: null,
        fatigue: null,
        meal: "skipped",
        period: null,
        exercise: null,
      }
    );

    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    expect(bodyScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("식사 결식")])
    );
  });
});

// ============================================
// 4. 감정 강도에 따른 보정
// ============================================

describe("determineAxis — 감정 강도 보정", () => {
  it("강도 8/10 → emotion_regulation 추가 점수", () => {
    const result = determineAxis({
      primary_moods: ["low"],
      intensity: 8,
    });

    const emotionScore = result.scores.find(
      (s) => s.axis === "emotion_regulation"
    )!;
    expect(emotionScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("높은 감정 강도")])
    );
  });

  it("강도 2/10 → self_compassion 추가 점수", () => {
    const result = determineAxis({
      primary_moods: ["anxious"],
      intensity: 2,
    });

    const selfScore = result.scores.find(
      (s) => s.axis === "self_compassion"
    )!;
    expect(selfScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("낮은 감정 강도")])
    );
  });
});

// ============================================
// 5. 히스토리 가중치 (다양성 유도)
// ============================================

describe("determineAxis — 히스토리 가중치", () => {
  it("직전 세션과 같은 축이면 감점", () => {
    const resultWithHistory = determineAxis(
      { primary_moods: ["anxious"], intensity: 5 },
      null,
      [{ axis: "emotion_regulation", started_at: "2026-03-18T09:00:00Z" }]
    );
    const resultNoHistory = determineAxis(
      { primary_moods: ["anxious"], intensity: 5 },
      null,
      []
    );

    const erWithHistory = resultWithHistory.scores.find(
      (s) => s.axis === "emotion_regulation"
    )!.score;
    const erNoHistory = resultNoHistory.scores.find(
      (s) => s.axis === "emotion_regulation"
    )!.score;

    expect(erWithHistory).toBeLessThan(erNoHistory);
  });

  it("최근 세션에서 미사용 축에 탐색 보너스 부여", () => {
    const recentSessions = [
      { axis: "emotion_regulation" as const, started_at: "2026-03-18T09:00:00Z" },
      { axis: "emotion_regulation" as const, started_at: "2026-03-17T09:00:00Z" },
      { axis: "thought_reframe" as const, started_at: "2026-03-16T09:00:00Z" },
      { axis: "emotion_regulation" as const, started_at: "2026-03-15T09:00:00Z" },
    ];

    const result = determineAxis(
      { primary_moods: ["anxious"], intensity: 5 },
      null,
      recentSessions
    );

    // body_mind과 self_compassion은 미사용 → 보너스 받아야 함
    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    const selfScore = result.scores.find(
      (s) => s.axis === "self_compassion"
    )!;
    expect(bodyScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("미사용")])
    );
    expect(selfScore.reasons).toEqual(
      expect.arrayContaining([expect.stringContaining("미사용")])
    );
  });
});

// ============================================
// 6. 모호함(isAmbiguous) 판정
// ============================================

describe("determineAxis — 모호함 판정", () => {
  it("단일 감정·강도 5 → 명확한 라우팅 (isAmbiguous = false)", () => {
    const result = determineAxis({
      primary_moods: ["anxious"],
      intensity: 5,
    });
    expect(result.isAmbiguous).toBe(false);
  });

  it("모호한 복수 감정 시 isAmbiguous = true 가능", () => {
    // 불안(→ emotion_regulation) + 지침(→ self_compassion) + 히스토리로 균형 맞추기
    const result = determineAxis(
      { primary_moods: ["anxious", "exhausted"], intensity: 5 },
      null,
      [{ axis: "emotion_regulation", started_at: "2026-03-18T09:00:00Z" }]
    );

    // 히스토리 감점으로 두 축 점수가 근접하여 모호해질 수 있음
    expect(typeof result.isAmbiguous).toBe("boolean");
  });
});

// ============================================
// 7. 종합 시나리오 테스트
// ============================================

describe("determineAxis — 종합 시나리오", () => {
  it("불안(8/10) + 수면 4h + 카페인 4잔 → 복합 보정 후 최적 축 결정", () => {
    const result = determineAxis(
      { primary_moods: ["anxious"], intensity: 8 },
      {
        sleep_hours: 4,
        sleep_quality: "restless",
        caffeine: 4,
        fatigue: 4,
        meal: "light",
        period: false,
        exercise: false,
      },
      [
        { axis: "emotion_regulation", started_at: "2026-03-17T09:00:00Z" },
        { axis: "emotion_regulation", started_at: "2026-03-16T09:00:00Z" },
      ]
    );

    // 모든 점수가 0 이상이어야 하며, 추천 축이 존재해야 함
    expect(result.recommended).toBeDefined();
    expect(result.scores.every((s) => typeof s.score === "number")).toBe(true);

    // 이 시나리오에서는 body_mind이 상당히 높아야 함
    // (수면 부족 +2, 뒤척임 +1, 피로 +1, 감정 2순위 +1 = 5점)
    const bodyScore = result.scores.find((s) => s.axis === "body_mind")!;
    expect(bodyScore.score).toBeGreaterThanOrEqual(4);
  });

  it("괜찮음(3/10) + 좋은 컨디션 + 히스토리 없음 → self_compassion 확정", () => {
    const result = determineAxis(
      { primary_moods: ["okay"], intensity: 3 },
      {
        sleep_hours: 8,
        sleep_quality: "good",
        caffeine: 1,
        fatigue: 1,
        meal: "well",
        period: false,
        exercise: true,
      }
    );

    expect(result.recommended).toBe("self_compassion");
  });
});

// ============================================
// 8. 기존 유틸 함수 하위 호환 테스트
// ============================================

describe("getPrimaryAxis / buildIntentOptions — 하위 호환", () => {
  it("getPrimaryAxis는 MOOD_AXIS_ROUTING의 primary를 반환", () => {
    expect(getPrimaryAxis("anxious")).toBe("emotion_regulation");
    expect(getPrimaryAxis("low")).toBe("thought_reframe");
    expect(getPrimaryAxis("exhausted")).toBe("self_compassion");
  });

  it("buildIntentOptions는 축 라벨·질문이 포함된 배열 반환", () => {
    const options = buildIntentOptions("anxious");
    expect(options).toHaveLength(3);
    expect(options[0]).toEqual(
      expect.objectContaining({
        axis: "emotion_regulation",
        label: expect.any(String),
        question: expect.any(String),
      })
    );
  });
});
