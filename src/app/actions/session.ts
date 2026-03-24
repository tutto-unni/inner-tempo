"use server";

import { createServerSupabaseClient, getOrCreateUserId } from "@/lib/supabase-server";
import { generateSessionSummary } from "@/lib/ai";
import type { ChatMessage, SessionContext } from "@/lib/ai";
import type { Axis } from "@/types/session";

// ============================================
// 공유 타입
// ============================================

/** 추가 필드 없이 성공/실패만 반환하는 액션 결과 */
export type SimpleResult = { ok: true } | { ok: false; error: string };

/** 추가 데이터를 포함한 성공/실패 결과 */
export type ActionResult<T extends object> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export type SaveSessionResult = ActionResult<{ sessionId: string }>;

// ============================================
// 에러 변환 유틸
// ============================================

function toErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

// ============================================
// Server Actions
// ============================================

/** session_entries 생성 (세션 시작 시) */
export async function createSessionEntry(
  moodEntryId: string,
  axis: Axis,
  intensityBefore: number
): Promise<SaveSessionResult> {
  if (!moodEntryId) {
    return { ok: false, error: "moodEntryId가 누락되었습니다." };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const userId = await getOrCreateUserId(supabase);

    if (!userId) {
      return { ok: false, error: "로그인이 필요합니다." };
    }

    const { data, error } = await supabase
      .from("session_entries")
      .insert({
        user_id: userId,
        mood_entry_id: moodEntryId,
        axis,
        intensity_before: intensityBefore,
      })
      .select("id")
      .single();

    if (error) throw error;
    return { ok: true, sessionId: data.id };
  } catch (err) {
    return { ok: false, error: toErrorMessage(err, "세션 생성 중 오류가 발생했어요.") };
  }
}

/** session_entries 완료 처리 (세션 종료 시) */
export async function completeSessionEntry(
  sessionId: string,
  intensityAfter: number,
  messages: ChatMessage[],
  context: SessionContext
): Promise<SimpleResult> {
  if (!sessionId) {
    return { ok: false, error: "sessionId가 누락되었습니다." };
  }

  try {
    const supabase = await createServerSupabaseClient();

    // AI 요약 생성 — 실패해도 세션 저장은 계속 진행
    const summary = await generateSessionSummary(messages, context);

    const responses = messages
      .filter((m) => m.role === "user")
      .map((m, i) => ({
        step_number: i + 1,
        response_type: "text" as const,
        value: m.content,
        responded_at: new Date().toISOString(),
      }));

    if (summary) {
      responses.push({
        step_number: responses.length + 1,
        response_type: "text",
        value: `[AI 요약] ${summary}`,
        responded_at: new Date().toISOString(),
      });
    }

    const { error } = await supabase
      .from("session_entries")
      .update({
        completed_at: new Date().toISOString(),
        is_completed: true,
        intensity_after: intensityAfter,
        responses,
      })
      .eq("id", sessionId);

    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: toErrorMessage(err, "세션 저장 중 오류가 발생했어요.") };
  }
}
