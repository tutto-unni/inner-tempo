import OpenAI from "openai";
import { readFileSync } from "fs";
import path from "path";
import type { Axis } from "@/types/session";
import type { PrimaryMood } from "@/types/mood";
import { MOOD_LABELS, AXIS_LABELS } from "@/types/index";

// ============================================
// 타입 정의
// ============================================

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** 세션 대화 깊이 — 사용자가 직접 선택 */
export type SessionDepth = "light" | "medium" | "deep";

export interface SessionContext {
  axis: Axis;
  moods: PrimaryMood[];
  intensity: number;
  journal?: string;
  sleepHours?: number;
  fatigue?: number;
  caffeine?: number;
  /** 사용자가 선택한 대화 깊이 (기본: light) */
  depth?: SessionDepth;
  /** 호흡 연습 후 체크인 결과 */
  breathingResult?: "similar" | "better" | "unclear";
}

// ============================================
// 시스템 프롬프트 로드 (모듈 레벨 캐시)
// ============================================

let _systemPromptCache: string | null = null;

function loadSystemPrompt(): string {
  if (_systemPromptCache) return _systemPromptCache;
  try {
    const filePath = path.join(process.cwd(), "src", "prompts", "system.md");
    _systemPromptCache = readFileSync(filePath, "utf-8");
    return _systemPromptCache;
  } catch {
    return "당신은 Inner Tempo의 정서 코치입니다. 따뜻하고 전문적인 어조로 감정을 신호로 읽어주세요.";
  }
}

// ============================================
// 컨텍스트 → 초기 메시지 변환 (types/ 상수 재사용)
// ============================================

export function buildInitialUserMessage(ctx: SessionContext): string {
  const moodStr = ctx.moods.map((m) => MOOD_LABELS[m]).join(", ");
  const axisLabel = AXIS_LABELS[ctx.axis];

  const depthLabel: Record<NonNullable<SessionContext["depth"]>, string> = {
    light:  "가볍게 보기 (최대 2문장, 해석 금지)",
    medium: "조금 더 정리하기 (최대 3문장, 현재 상태 중심)",
    deep:   "천천히 깊게 보기 (최대 4문장, 패턴 탐색 가능)",
  };
  const breathingLabel: Record<NonNullable<SessionContext["breathingResult"]>, string> = {
    similar: "호흡 후 비슷해요",
    better:  "호흡 후 조금 편해졌어요",
    unclear: "호흡 후 잘 모르겠어요",
  };

  const lines: string[] = [
    `[세션 정보]`,
    `축: ${axisLabel}`,
    `감정: ${moodStr}`,
    `강도: ${ctx.intensity}/10`,
    `대화 깊이: ${depthLabel[ctx.depth ?? "light"]}`,
  ];
  if (ctx.breathingResult) lines.push(`호흡 체크인: ${breathingLabel[ctx.breathingResult]}`);
  if (ctx.journal) lines.push(`오늘의 기록: "${ctx.journal}"`);
  if (ctx.sleepHours !== undefined) lines.push(`수면: ${ctx.sleepHours}h`);
  if (ctx.fatigue !== undefined) lines.push(`피로도: ${ctx.fatigue}/5`);
  if (ctx.caffeine !== undefined && ctx.caffeine > 0) {
    lines.push(`카페인: ${ctx.caffeine}잔`);
  }
  lines.push(``, `세션을 시작해 주세요.`);
  return lines.join("\n");
}

// ============================================
// OpenAI 클라이언트
// ============================================

if (!process.env.OPENAI_API_KEY) {
  console.warn("[ai.ts] OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.");
}

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const MODEL = "gpt-4o" as const;

// ============================================
// 스트리밍 채팅 함수
// ============================================

/**
 * gpt-4o 스트리밍 응답.
 * system.md 페르소나를 system 메시지로 전달하고,
 * ReadableStream<Uint8Array>를 반환하여 API Route에서 직접 사용 가능.
 */
export async function streamChat(
  messages: ChatMessage[],
  ctx: SessionContext
): Promise<ReadableStream<Uint8Array>> {
  const systemPrompt = loadSystemPrompt();

  const stream = await client.chat.completions.create({
    model: MODEL,
    max_tokens: 1024,
    stream: true,
    messages: [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    ],
    // 세션 컨텍스트를 메타데이터로 활용 (향후 로깅/모니터링용)
    user: `axis:${ctx.axis}`,
  });

  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) {
            controller.enqueue(encoder.encode(delta));
          }
        }
      } catch (err) {
        // 스트림 도중 에러 발생 시 에러 메시지를 스트림에 포함
        const errorText = err instanceof Error ? err.message : "스트리밍 중 오류가 발생했어요.";
        controller.enqueue(encoder.encode(`\n\n[오류: ${errorText}]`));
      } finally {
        controller.close();
      }
    },
  });
}

// ============================================
// 세션 요약 함수
// ============================================

/**
 * 세션 완료 후 AI 요약 생성 (스트리밍 없음).
 * 대화 전체를 받아 2–3문장 한국어 요약 반환.
 * 실패 시 빈 문자열 반환 (세션 저장 자체는 계속 진행).
 */
export async function generateSessionSummary(
  messages: ChatMessage[],
  ctx: SessionContext
): Promise<string> {
  if (messages.length === 0) return "";

  try {
    const moodStr = ctx.moods.map((m) => MOOD_LABELS[m]).join(", ");
    const axisLabel = AXIS_LABELS[ctx.axis];

    const summaryPrompt = [
      `아래는 '${axisLabel}' 세션의 대화 내용입니다.`,
      `감정: ${moodStr}, 강도: ${ctx.intensity}/10`,
      ``,
      messages
        .map((m) => `[${m.role === "user" ? "사용자" : "코치"}] ${m.content}`)
        .join("\n"),
      ``,
      `이 세션을 2–3문장으로 따뜻하게 요약해 주세요.`,
      `사용자가 어떤 감정을 다뤘고 어떤 연습을 했는지를 담아주세요.`,
      `한국어로 작성하세요.`,
    ].join("\n");

    const response = await client.chat.completions.create({
      model: MODEL,
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content: "당신은 심리 코치입니다. 짧고 따뜻하게 세션을 요약해 주세요. 한국어로만 답하세요.",
        },
        { role: "user", content: summaryPrompt },
      ],
    });

    return response.choices[0]?.message?.content ?? "";
  } catch (err) {
    console.error("[generateSessionSummary] AI 요약 생성 실패:", err instanceof Error ? err.message : err);
    return "";
  }
}
