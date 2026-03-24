import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { signOut } from "@/app/actions/auth";
import NicknameForm from "@/components/settings/NicknameForm";

export const metadata: Metadata = {
  title: "설정 — Inner Tempo",
};

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
  error: "#C0392B",
};

function NavBar() {
  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "rgba(245,247,246,0.88)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.mist}`,
        height: 56,
        display: "flex",
        alignItems: "center",
        paddingInline: 24,
        gap: 4,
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
          marginRight: "auto",
        }}
      >
        Inner Tempo
      </Link>
      {[
        { href: "/", label: "홈" },
        { href: "/dashboard", label: "대시보드" },
        { href: "/library", label: "라이브러리" },
        { href: "/settings", label: "설정", active: true },
      ].map(({ href, label, active }) => (
        <Link
          key={href}
          href={href}
          style={{
            fontSize: 13,
            fontWeight: active ? 600 : 400,
            color: active ? C.lake : C.moss,
            textDecoration: "none",
            padding: "6px 12px",
            borderRadius: 8,
            background: active ? `rgba(74,122,107,0.08)` : "transparent",
          }}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontSize: 11,
        fontWeight: 600,
        color: C.moss,
        textTransform: "uppercase",
        letterSpacing: "0.1em",
        marginBottom: 8,
      }}
    >
      {children}
    </p>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 20,
        border: `1px solid ${C.mist}`,
        padding: "0 20px",
        boxShadow: "0 2px 12px rgba(45,74,64,0.05)",
      }}
    >
      {children}
    </div>
  );
}

function SettingRow({
  icon,
  title,
  description,
  value,
  last,
}: {
  icon: string;
  title: string;
  description: string;
  value?: string;
  last?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "18px 0",
        borderBottom: last ? "none" : `1px solid ${C.mist}`,
      }}
    >
      <span style={{ fontSize: 22, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: C.deep, marginBottom: 2 }}>
          {title}
        </p>
        <p style={{ fontSize: 12, color: C.moss, lineHeight: 1.5 }}>{description}</p>
      </div>
      {value && (
        <span
          style={{
            fontSize: 12,
            color: C.moss,
            background: C.mist,
            padding: "4px 10px",
            borderRadius: 20,
            flexShrink: 0,
            fontFamily: "monospace",
          }}
        >
          {value}
        </span>
      )}
    </div>
  );
}

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const isAnonymous = !user || user.is_anonymous;
  const email = user?.email ?? null;
  const sessionId = user ? user.id.slice(0, 8) + "..." : null;
  const createdAt = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("ko-KR", {
        year: "numeric", month: "long", day: "numeric",
      })
    : null;

  // 닉네임 조회
  let currentNickname: string | null = null;
  if (user?.id) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .single();
    currentNickname = profile?.display_name ?? null;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cloud,
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      <NavBar />

      <main style={{ maxWidth: 640, margin: "0 auto", padding: "40px 24px 80px" }}>
        {/* 헤더 */}
        <div style={{ marginBottom: 40 }}>
          <p
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: C.moss,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              marginBottom: 8,
            }}
          >
            Settings
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 24,
              fontWeight: 700,
              color: C.deep,
            }}
          >
            설정
          </h1>
        </div>

        {/* ── 닉네임 섹션 ── */}
        <section style={{ marginBottom: 32 }}>
          <SectionTitle>닉네임</SectionTitle>
          <Card>
            <NicknameForm currentNickname={currentNickname} />
          </Card>
        </section>

        {/* ── 계정 섹션 ── */}
        <section style={{ marginBottom: 32 }}>
          <SectionTitle>계정</SectionTitle>
          <Card>
            {isAnonymous ? (
              /* 익명 상태 */
              <>
                <SettingRow
                  icon="👤"
                  title="익명 세션으로 이용 중"
                  description="로그인하면 기기 간 동기화, 데이터 영구 보존이 가능해요."
                />
                <div
                  style={{
                    padding: "20px 0",
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <Link
                    href="/auth"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      height: 44,
                      paddingInline: 20,
                      background: C.lake,
                      color: C.cloud,
                      fontSize: 13,
                      fontWeight: 600,
                      borderRadius: 12,
                      textDecoration: "none",
                    }}
                  >
                    계정 만들기 / 로그인
                  </Link>
                  <p style={{ fontSize: 11, color: C.pond, lineHeight: 1.6, alignSelf: "center" }}>
                    기존 기록을 유지하며 계정을 연결할 수 있어요
                  </p>
                </div>
              </>
            ) : (
              /* 로그인 상태 */
              <>
                <SettingRow
                  icon="✅"
                  title="로그인됨"
                  description={email ?? "이메일 계정으로 연결되어 있어요."}
                  value={email ? "이메일" : undefined}
                />
                {sessionId && (
                  <SettingRow
                    icon="🪪"
                    title="세션 ID"
                    description="고유한 사용자 ID예요."
                    value={sessionId}
                  />
                )}
                {/* 로그아웃 버튼 — Server Action */}
                <div style={{ padding: "20px 0" }}>
                  <form action={signOut}>
                    <button
                      type="submit"
                      style={{
                        height: 44,
                        paddingInline: 20,
                        borderRadius: 12,
                        border: `1.5px solid ${C.mist}`,
                        background: "transparent",
                        color: C.error,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      로그아웃
                    </button>
                  </form>
                </div>
              </>
            )}
          </Card>
        </section>

        {/* ── 세션 정보 ── */}
        {(sessionId || createdAt) && (
          <section style={{ marginBottom: 32 }}>
            <SectionTitle>내 세션</SectionTitle>
            <Card>
              {createdAt && (
                <SettingRow
                  icon="📅"
                  title="세션 시작일"
                  description="이 기기에서 Inner Tempo를 처음 사용하기 시작한 날이에요."
                  value={createdAt}
                />
              )}
              <SettingRow
                icon="🔒"
                title="개인정보 보호"
                description="모든 감정 기록은 암호화되어 저장돼요. 제3자와 공유하지 않아요."
                last
              />
            </Card>
          </section>
        )}

        {/* ── 앱 정보 ── */}
        <section style={{ marginBottom: 40 }}>
          <SectionTitle>앱 정보</SectionTitle>
          <Card>
            <SettingRow
              icon="🌿"
              title="Inner Tempo"
              description="AI 기반 정서 코칭 대시보드 · Still Water 디자인 시스템"
              value="v0.1.0"
            />
            <SettingRow
              icon="🤖"
              title="AI 모델"
              description="GPT-4o 기반 정서 코치가 세션을 진행해요. 대화 내용은 요약 후 저장됩니다."
              value="GPT-4o"
              last
            />
          </Card>
        </section>

        {/* 하단 네비게이션 */}
        <Link
          href="/dashboard"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 48,
            borderRadius: 14,
            background: C.lake,
            color: C.cloud,
            fontSize: 14,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          대시보드로 돌아가기
        </Link>
      </main>
    </div>
  );
}
