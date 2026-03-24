import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "로그인 — Inner Tempo",
};

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

export default async function AuthPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  // 이미 이메일로 로그인된 경우 대시보드로 이동
  const isLoggedInWithEmail = user && !user.is_anonymous;
  if (isLoggedInWithEmail) {
    redirect("/dashboard");
  }

  const isAnonymous = user?.is_anonymous ?? true;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cloud,
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* 심플 헤더 */}
      <header
        style={{
          height: 56,
          display: "flex",
          alignItems: "center",
          paddingInline: 24,
          borderBottom: `1px solid ${C.mist}`,
        }}
      >
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-display, serif)",
            fontSize: 15,
            fontWeight: 700,
            color: C.deep,
            textDecoration: "none",
          }}
        >
          Inner Tempo
        </Link>
        <Link
          href="/dashboard"
          style={{
            marginLeft: "auto",
            fontSize: 13,
            color: C.moss,
            textDecoration: "none",
          }}
        >
          대시보드로 →
        </Link>
      </header>

      {/* 메인 */}
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
        }}
      >
        <div style={{ width: "100%", maxWidth: 400 }}>
          <AuthForm isAnonymous={isAnonymous} />

          {/* 익명 세션 설명 */}
          {isAnonymous && (
            <p
              style={{
                fontSize: 11,
                color: C.moss,
                textAlign: "center",
                marginTop: 20,
                lineHeight: 1.7,
              }}
            >
              현재 익명 세션으로 이용 중이에요.
              <br />
              계정을 만들면 어떤 기기에서도 기록에 접근할 수 있어요.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
