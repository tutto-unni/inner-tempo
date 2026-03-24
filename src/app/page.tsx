import type { Metadata } from "next";
import Link from "next/link";
import MoodEntryFormWrapper from "@/components/mood-checker/MoodEntryFormWrapper";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const metadata: Metadata = {
  title: "Inner Tempo — 오늘의 감정 기록",
};

// ============================================
// 오늘의 인사이트 — 날짜 기반으로 매일 다른 문장
// ============================================

const DAILY_INSIGHTS = [
  "몸이 먼저 알고, 그 다음에 마음이 알아차립니다.",
  "감정을 억누르면 사라지지 않고, 더 큰 목소리로 돌아옵니다.",
  "지금 이 순간을 있는 그대로 바라보는 것이 가장 큰 용기입니다.",
  "완벽한 하루보다 솔직한 하루가 나를 더 단단하게 합니다.",
  "피로는 '쉬어도 된다'는 몸의 언어입니다.",
  "슬픔은 잃은 것이 소중했다는 증거예요.",
  "불안은 미래를 걱정하는 마음이 보내는 신호입니다.",
  "아무것도 하지 않는 시간도 충분히 가치 있는 시간이에요.",
  "감정에 이름을 붙이면 그것을 조금 더 다룰 수 있게 됩니다.",
  "오늘 기분이 어떤지 아는 것만으로도 충분합니다.",
  "자신에게 친절한 것은 나약함이 아니라 지혜입니다.",
  "변화는 작은 알아차림에서 시작됩니다.",
  "내가 느끼는 것은 틀린 게 아니에요. 그냥 나의 경험입니다.",
  "호흡 하나가 지금 이 순간으로 데려다줍니다.",
  "좋은 날도, 힘든 날도 모두 나의 일부입니다.",
  "생각이 많아질 때는 잠깐 멈추는 것이 앞으로 나아가는 방법입니다.",
  "나를 돌보는 일은 사치가 아니라 필수입니다.",
  "지쳤다면 그것이 지금 내게 가장 솔직한 신호예요.",
  "감정을 기록하는 것은 나를 더 잘 알아가는 길입니다.",
  "괜찮지 않아도 괜찮습니다. 지금 이대로도 충분해요.",
  "숨을 내쉬는 것만으로도 긴장이 조금씩 풀립니다.",
  "오늘 나에게 가장 필요한 것이 무엇인지 물어보세요.",
  "작은 기쁨도 충분히 기뻐할 자격이 있습니다.",
];

function getDailyInsight(): string {
  const now = new Date();
  // 연도와 날짜를 조합해 결정론적 인덱스 계산
  const start = new Date(now.getFullYear(), 0, 0);
  const diff  = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return DAILY_INSIGHTS[dayOfYear % DAILY_INSIGHTS.length];
}

// ============================================
// 페이지
// ============================================

export default async function HomePage() {
  // 닉네임 조회 (비로그인/익명이면 null)
  let nickname: string | null = null;
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .single();
      nickname = profile?.display_name ?? null;
    }
  } catch {
    // 인증 오류 시 닉네임 없이 진행
  }

  const todayInsight = getDailyInsight();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F5F7F6",
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      {/* ─── 상단 네비 ─── */}
      <nav
        style={{
          position: "sticky", top: 0, zIndex: 50,
          background: "rgba(245,247,246,0.88)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid #E0EBE7",
          height: 56,
          display: "flex", alignItems: "center", paddingInline: 24, gap: 4,
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-display, serif)",
            fontSize: 15, fontWeight: 700, color: "#2D4A40",
            marginRight: "auto",
          }}
        >
          Inner Tempo
        </span>
        {[
          { href: "/", label: "홈", active: true },
          { href: "/dashboard", label: "대시보드" },
          { href: "/library", label: "라이브러리" },
          { href: "/settings", label: "설정" },
        ].map(({ href, label, active }) => (
          <Link
            key={href}
            href={href}
            style={{
              fontSize: 13, fontWeight: active ? 600 : 400,
              color: active ? "#4A7A6B" : "#7BA396",
              textDecoration: "none", padding: "6px 12px", borderRadius: 8,
              background: active ? "rgba(74,122,107,0.08)" : "transparent",
            }}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* ─── 메인 ─── */}
      <main
        style={{
          maxWidth: 480,
          margin: "0 auto",
          padding: "40px 24px 80px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 32,
        }}
      >
        {/* 인사말 */}
        <div style={{ textAlign: "center", width: "100%" }}>
          <p style={{ fontSize: 13, color: "#7BA396", marginBottom: 6 }}>
            {nickname ? `안녕하세요, ${nickname}님 👋` : "안녕하세요 👋"}
          </p>
          <h1
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 24, fontWeight: 700, color: "#2D4A40",
              lineHeight: 1.35, marginBottom: 10,
            }}
          >
            오늘은 어떤 느낌이에요?
          </h1>
          <p style={{ fontSize: 14, color: "#7BA396", lineHeight: 1.65 }}>
            감정은 고쳐야 할 결함이 아니라, 읽어야 할 언어입니다.
          </p>
        </div>

        {/* 오늘의 인사이트 카드 */}
        <div
          style={{
            width: "100%", background: "#E0EBE7", borderRadius: 16,
            padding: "18px 20px",
          }}
        >
          <p style={{ fontSize: 10, fontWeight: 600, color: "#4A7A6B",
            textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 8 }}>
            오늘의 인사이트
          </p>
          <p
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 14, color: "#2D4A40", lineHeight: 1.6,
            }}
          >
            &ldquo;{todayInsight}&rdquo;
          </p>
        </div>

        {/* 감정 입력 폼 */}
        <MoodEntryFormWrapper />

        {/* 대시보드 링크 */}
        <Link
          href="/dashboard"
          style={{
            fontSize: 12, color: "#B5CFC5", textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          이전 기록 보기 →
        </Link>
      </main>
    </div>
  );
}
