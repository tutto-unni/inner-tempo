import type { Axis } from "./session";
import type { PrimaryMood } from "./mood";

/** 인사이트 카테고리 */
export type InsightCategory =
  | "정서 인식·조절"
  | "생각과 해석"
  | "몸과 마음"
  | "자기관계·자기연민"
  | "관계와 경계"
  | "회복과 쉼";

/** 카테고리 → 축 매핑 */
export const CATEGORY_AXIS_MAP: Record<InsightCategory, Axis | null> = {
  "정서 인식·조절": "emotion_regulation",
  "생각과 해석": "thought_reframe",
  "몸과 마음": "body_mind",
  "자기관계·자기연민": "self_compassion",
  "관계와 경계": null,
  "회복과 쉼": null,
} as const;

/** 인사이트 콘텐츠 타입 */
export type InsightType = "card" | "blog";

/** 인사이트 콘텐츠 (DB 행 대응) */
export interface InsightContent {
  id: string;
  type: InsightType;
  category: InsightCategory;
  axis: Axis | null;
  title: string;
  highlight: string;
  body: string;
  read_time_min: number;
  tags: string[];
  mood_match: PrimaryMood[];
  created_at: string;
  updated_at: string;
}

/** 사용자 북마크 */
export interface InsightBookmark {
  id: string;
  user_id: string;
  insight_id: string;
  created_at: string;
}

/** 인사이트 반응 */
export type InsightReactionType = "helpful" | "revisit";

export interface InsightReaction {
  id: string;
  user_id: string;
  insight_id: string;
  reaction: InsightReactionType;
  created_at: string;
}
