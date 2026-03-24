"use server";

import { createServerSupabaseClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export type AuthResult =
  | { ok: true; message?: string }
  | { ok: false; error: string };

// ============================================
// 로그인
// ============================================

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const msg =
      error.message === "Invalid login credentials"
        ? "이메일 또는 비밀번호가 맞지 않아요."
        : error.message;
    return { ok: false, error: msg };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ============================================
// 회원가입
// ============================================

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<AuthResult> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signUp({ email, password });

  if (error) {
    const msg =
      error.message === "User already registered"
        ? "이미 가입된 이메일이에요. 로그인해 주세요."
        : error.message;
    return { ok: false, error: msg };
  }

  // Supabase 대시보드에서 이메일 확인 비활성화 시 바로 로그인됨
  // 활성화 시 이메일 인증 필요
  return { ok: true, message: "가입이 완료됐어요! 이메일을 확인해 주세요." };
}

// ============================================
// 익명 → 이메일 계정 연결 (기존 데이터 유지)
// ============================================

/**
 * 현재 익명 세션에 이메일+비밀번호를 연결한다.
 * user_id가 그대로 유지되므로 기존 기록이 사라지지 않는다.
 * Supabase에서 이메일 인증 링크를 발송한다.
 */
export async function linkEmailToAnonymous(
  email: string,
  password: string
): Promise<AuthResult> {
  const supabase = await createServerSupabaseClient();

  // 익명 계정에 이메일을 추가 — user_id 유지
  const { error } = await supabase.auth.updateUser({ email, password });

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    message: "이메일로 인증 링크를 보냈어요. 확인 후 계정이 연결됩니다.",
  };
}

// ============================================
// 닉네임 업데이트
// ============================================

export async function updateNickname(nickname: string): Promise<AuthResult> {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user?.id) return { ok: false, error: "로그인이 필요해요." };

  const trimmed = nickname.trim();
  if (trimmed.length === 0) return { ok: false, error: "닉네임을 입력해주세요." };
  if (trimmed.length > 20) return { ok: false, error: "닉네임은 20자 이내로 입력해주세요." };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: trimmed })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, message: "닉네임이 저장됐어요." };
}

// ============================================
// 로그아웃
// ============================================

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
