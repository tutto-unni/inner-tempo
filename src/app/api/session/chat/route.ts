import { NextRequest, NextResponse } from "next/server";
import { streamChat, buildInitialUserMessage } from "@/lib/ai";
import type { ChatMessage, SessionContext } from "@/lib/ai";
import type { Axis } from "@/types/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ── 유효한 축 목록 ──────────────────────────────────────────
const VALID_AXES: Axis[] = [
  "emotion_regulation",
  "thought_reframe",
  "body_mind",
  "self_compassion",
];

// ── 런타임 요청 바디 검증 ──────────────────────────────────

interface ChatRequestBody {
  messages: ChatMessage[];
  context: SessionContext;
  isFirstTurn?: boolean;
}

function validateBody(body: unknown): { valid: true; data: ChatRequestBody } | { valid: false; reason: string } {
  if (!body || typeof body !== "object") {
    return { valid: false, reason: "요청 바디가 올바른 JSON 형식이 아닙니다." };
  }

  const b = body as Record<string, unknown>;

  if (!b.context || typeof b.context !== "object") {
    return { valid: false, reason: "context가 누락되었습니다." };
  }

  const ctx = b.context as Record<string, unknown>;

  if (!ctx.axis || !VALID_AXES.includes(ctx.axis as Axis)) {
    return { valid: false, reason: `context.axis는 ${VALID_AXES.join(" | ")} 중 하나여야 합니다.` };
  }

  if (!Array.isArray(ctx.moods) || ctx.moods.length === 0) {
    return { valid: false, reason: "context.moods는 1개 이상의 감정을 포함해야 합니다." };
  }

  if (!Array.isArray(b.messages)) {
    return { valid: false, reason: "messages 배열이 누락되었습니다." };
  }

  return { valid: true, data: b as unknown as ChatRequestBody };
}

// ── POST 핸들러 ────────────────────────────────────────────

/**
 * POST /api/session/chat
 *
 * body: { messages, context, isFirstTurn? }
 * → 스트리밍 텍스트 응답 반환.
 * `[SESSION_COMPLETE]` 태그 감지 시 클라이언트에서 세션 종료 처리.
 */
export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const validation = validateBody(raw);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.reason }, { status: 400 });
    }

    const { messages, context, isFirstTurn } = validation.data;

    const chatMessages: ChatMessage[] = isFirstTurn
      ? [{ role: "user", content: buildInitialUserMessage(context) }]
      : messages;

    if (chatMessages.length === 0) {
      return NextResponse.json({ error: "messages가 비어 있습니다." }, { status: 400 });
    }

    const stream = await streamChat(chatMessages, context);

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache, no-store",
      },
    });
  } catch (err) {
    console.error("[POST /api/session/chat]", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "AI 응답 생성 중 오류가 발생했어요." },
      { status: 500 }
    );
  }
}
