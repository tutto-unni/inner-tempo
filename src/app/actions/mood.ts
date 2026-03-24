"use server";

import { createServerSupabaseClient, getOrCreateUserId } from "@/lib/supabase-server";
import type { MoodEntryInsert } from "@/types/mood";
import type { ConditionEntryInsert } from "@/types/condition";
import type { ActionResult, SimpleResult } from "./session";

// ============================================
// 에러 변환 유틸
// ============================================

/**
 * unknown 타입의 에러에서 메시지를 추출한다.
 * Error 인스턴스, PostgrestError(객체), 원시값 모두 처리.
 */
function toErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null && "message" in err) {
    return String((err as Record<string, unknown>).message);
  }
  return fallback;
}

// ============================================
// Server Actions
// ============================================

/** mood_entries 테이블에 감정 기록 저장 */
export async function saveMoodEntry(
  payload: MoodEntryInsert
): Promise<ActionResult<{ moodEntryId: string }>> {
  try {
    const supabase = await createServerSupabaseClient();
    const userId = await getOrCreateUserId(supabase);

    if (!userId) {
      return {
        ok: false,
        error: "로그인이 필요합니다. Supabase > Authentication > Providers > Anonymous Sign-ins를 활성화해 주세요.",
      };
    }

    const { data, error } = await supabase
      .from("mood_entries")
      .insert({
        user_id: userId,
        primary_moods: payload.primary_moods,
        intensity: payload.intensity,
        journal: payload.journal ?? null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[saveMoodEntry] Supabase 오류:", error.message, "| code:", error.code);
      throw error;
    }
    return { ok: true, moodEntryId: data.id };
  } catch (err) {
    const message = toErrorMessage(err, "저장 중 오류가 발생했어요.");
    console.error("[saveMoodEntry] catch:", message);
    return { ok: false, error: message };
  }
}

/** condition_entries 테이블에 컨디션 기록 저장 */
export async function saveConditionEntry(
  moodEntryId: string,
  payload: ConditionEntryInsert
): Promise<SimpleResult> {
  try {
    const supabase = await createServerSupabaseClient();
    const userId = await getOrCreateUserId(supabase);

    if (!userId) {
      return { ok: false, error: "로그인이 필요합니다." };
    }

    const { error } = await supabase.from("condition_entries").insert({
      user_id: userId,
      mood_entry_id: moodEntryId,
      sleep_hours: payload.sleep_hours ?? null,
      sleep_quality: payload.sleep_quality ?? null,
      caffeine: payload.caffeine ?? null,
      alcohol: payload.alcohol ?? null,
      meal: payload.meal ?? null,
      fatigue: payload.fatigue ?? null,
      period: payload.period ?? null,
      exercise: payload.exercise ?? null,
      sunshine: payload.sunshine ?? null,
      screen_time_long: payload.screen_time_long ?? null,
      social_heavy: payload.social_heavy ?? null,
      alone_time: payload.alone_time ?? null,
      sedentary: payload.sedentary ?? null,
      late_night: payload.late_night ?? null,
      body_discomfort: payload.body_discomfort ?? null,
    });

    if (error) {
      console.error("[saveConditionEntry] Supabase 오류:", error.message, "| code:", error.code);
      throw error;
    }
    return { ok: true };
  } catch (err) {
    const message = toErrorMessage(err, "저장 중 오류가 발생했어요.");
    console.error("[saveConditionEntry] catch:", message);
    return { ok: false, error: message };
  }
}
