import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import type { SupabaseClient } from "@supabase/supabase-js";

// ============================================
// 환경 변수 검증 (서버 시작 시 1회)
// ============================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(
    "[supabase-server] 필수 환경 변수 누락:",
    !SUPABASE_URL ? "NEXT_PUBLIC_SUPABASE_URL" : "",
    !SUPABASE_ANON_KEY ? "NEXT_PUBLIC_SUPABASE_ANON_KEY" : ""
  );
}

// ============================================
// 서버용 Supabase 클라이언트
// ============================================

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    SUPABASE_URL!,
    SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component에서 호출 시 쿠키 쓰기 불가 — 무시
          }
        },
      },
    }
  );
}

// ============================================
// 인증 헬퍼
// ============================================

/**
 * 인증된 사용자 ID를 반환한다.
 * 세션이 없으면 익명 로그인을 시도해 임시 UUID를 발급받는다.
 * userId 확보 후 profiles row를 upsert해 FK 제약 위반을 방지한다.
 *
 * @requires Supabase Dashboard > Authentication > Providers > Anonymous Sign-ins 활성화
 * @returns 사용자 UUID 또는 null (익명 로그인 실패 시)
 */
export async function getOrCreateUserId(
  supabase: SupabaseClient<Database>
): Promise<string | null> {
  const { data: { user }, error: getUserError } = await supabase.auth.getUser();

  let userId: string | null = user?.id ?? null;

  // "Auth session missing!" = 세션 없는 정상 상태 (비로그인) → 무시
  // 그 외 예상치 못한 에러만 기록
  if (!userId) {
    if (getUserError && getUserError.message !== "Auth session missing!") {
      console.error("[getOrCreateUserId] getUser 예상치 못한 오류:", getUserError.message);
    }

    // 익명 로그인으로 임시 세션 발급
    const { data, error: signInError } = await supabase.auth.signInAnonymously();

    if (signInError) {
      console.error(
        "[getOrCreateUserId] 익명 로그인 실패:", signInError.message,
        "\n→ Supabase 대시보드 > Authentication > Providers > Anonymous Sign-ins 활성화 필요"
      );
      return null;
    }

    userId = data.user?.id ?? null;
  }

  if (!userId) return null;

  // profiles row 보장: 스키마 리셋 등으로 auth.users는 존재하지만
  // profiles row가 없는 경우 FK 제약 위반을 방지
  const { error: upsertError } = await supabase
    .from("profiles")
    .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });

  if (upsertError) {
    // upsert 실패는 치명적이지 않을 수 있으나 기록해 둠
    console.error("[getOrCreateUserId] profiles upsert 실패:", upsertError.message);
  }

  return userId;
}
