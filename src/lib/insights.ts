import type { InsightContent, InsightCategory } from "@/types/insight";
import emotionData from "@/data/insights/emotion-regulation.json";
import thoughtData from "@/data/insights/thought-reframe.json";
import bodyData from "@/data/insights/body-mind.json";
import selfData from "@/data/insights/self-compassion.json";
import relationsData from "@/data/insights/relationships.json";
import recoveryData from "@/data/insights/recovery.json";

// JSON 배열을 InsightContent 타입으로 캐스팅
const ALL_INSIGHTS: InsightContent[] = [
  ...(emotionData as InsightContent[]),
  ...(thoughtData as InsightContent[]),
  ...(bodyData as InsightContent[]),
  ...(selfData as InsightContent[]),
  ...(relationsData as InsightContent[]),
  ...(recoveryData as InsightContent[]),
];

/** 전체 인사이트 반환 (카테고리 필터 선택적) */
export function getAllInsights(category?: InsightCategory): InsightContent[] {
  if (!category) return ALL_INSIGHTS;
  return ALL_INSIGHTS.filter((i) => i.category === category);
}

/** ID로 인사이트 단건 조회 */
export function getInsightById(id: string): InsightContent | undefined {
  return ALL_INSIGHTS.find((i) => i.id === id);
}

/** 전체 카테고리 목록 (중복 제거, 데이터 순서 유지) */
export function getAllCategories(): InsightCategory[] {
  const seen = new Set<InsightCategory>();
  for (const insight of ALL_INSIGHTS) {
    seen.add(insight.category);
  }
  return Array.from(seen);
}

/** 관련 인사이트 추천 (같은 카테고리, 현재 ID 제외) */
export function getRelatedInsights(
  insight: InsightContent,
  limit = 3
): InsightContent[] {
  return ALL_INSIGHTS.filter(
    (i) => i.id !== insight.id && i.category === insight.category
  ).slice(0, limit);
}
