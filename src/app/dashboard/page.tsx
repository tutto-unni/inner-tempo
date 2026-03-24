import type { Metadata } from "next";
import Link from "next/link";
import { COLORS } from "@/components/dashboard/mock-data";
import {
  MoodFlowChart,
  MoodFrequency,
  ConditionOverlay,
} from "@/components/dashboard/DashboardCharts";
import AiWeeklySummary from "@/components/dashboard/AiWeeklySummary";
import ChangeTracker from "@/components/dashboard/ChangeTracker";
import WeeklyHeatmap from "@/components/dashboard/WeeklyHeatmap";
import { fetchDashboardData, generateWeeklyInsight } from "@/lib/dashboard";

export const metadata: Metadata = {
  title: "대시보드 — Inner Tempo",
};

// ============================================
// 공용 UI 원자 컴포넌트
// ============================================

function DashCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 24,
        border: `1px solid ${COLORS.mist}`,
        padding: "24px",
        boxShadow: "0 2px 16px rgba(45,74,64,0.06)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function AiCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: COLORS.mist,
        borderRadius: 24,
        padding: "24px",
        boxShadow: "0 2px 16px rgba(45,74,64,0.06)",
      }}
    >
      {children}
    </div>
  );
}

function SectionLabel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <p
      style={{
        fontSize: 10,
        fontWeight: 600,
        color: COLORS.moss,
        textTransform: "uppercase",
        letterSpacing: "0.12em",
        marginBottom: 16,
        ...style,
      }}
    >
      {children}
    </p>
  );
}

// ============================================
// 상단: 인사말 + CTA
// ============================================

function DashboardHeader({ hasRealData }: { hasRealData: boolean }) {
  const today = new Date();
  const dateStr = today.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <div
      style={{
        marginBottom: 32,
        paddingBottom: 24,
        borderBottom: `1px solid ${COLORS.mist}`,
      }}
    >
      <p style={{ fontSize: 13, color: COLORS.moss, marginBottom: 4 }}>
        {dateStr}
      </p>
      <h1
        style={{
          fontFamily: "var(--font-display, serif)",
          fontSize: 22,
          fontWeight: 700,
          color: COLORS.deep,
          lineHeight: 1.35,
          marginBottom: 20,
        }}
      >
        {hasRealData ? "이번 주 감정 리포트예요" : "오늘은 어떤 느낌이에요?"}
      </h1>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            height: 44,
            paddingInline: 20,
            background: COLORS.lake,
            color: COLORS.cloud,
            fontSize: 13,
            fontWeight: 600,
            borderRadius: 12,
            textDecoration: "none",
            boxShadow: "0 2px 8px rgba(74,122,107,0.25)",
          }}
        >
          <span>+</span>
          오늘의 감정 기록하기
        </Link>

        <Link
          href="/library"
          style={{
            display: "inline-flex",
            alignItems: "center",
            height: 44,
            paddingInline: 20,
            background: "transparent",
            color: COLORS.moss,
            fontSize: 13,
            fontWeight: 500,
            borderRadius: 12,
            textDecoration: "none",
            border: `1.5px solid ${COLORS.mist}`,
          }}
        >
          인사이트 라이브러리
        </Link>
      </div>
    </div>
  );
}

// ============================================
// 이번 주 스냅샷 바
// ============================================

function WeeklySnapshots({
  recordedDays,
  completedSessions,
  okayRatio,
  avgSleep,
}: {
  recordedDays: number;
  completedSessions: number;
  okayRatio: number;
  avgSleep: string;
}) {
  const items = [
    { emoji: "📝", label: "기록한 날", value: `${recordedDays}일` },
    { emoji: "✅", label: "완료 세션", value: `${completedSessions}회` },
    { emoji: "😌", label: "괜찮음 비율", value: `${okayRatio}%` },
    { emoji: "💤", label: "평균 수면", value: avgSleep },
  ];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 10,
        marginBottom: 24,
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          style={{
            background: "#fff",
            borderRadius: 16,
            border: `1px solid ${COLORS.mist}`,
            padding: "14px 10px",
            textAlign: "center",
            boxShadow: "0 1px 8px rgba(45,74,64,0.04)",
          }}
        >
          <span style={{ fontSize: 18 }}>{item.emoji}</span>
          <p
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 17,
              fontWeight: 700,
              color: COLORS.lake,
              marginTop: 4,
              marginBottom: 2,
              lineHeight: 1,
            }}
          >
            {item.value}
          </p>
          <p style={{ fontSize: 10, color: COLORS.moss }}>{item.label}</p>
        </div>
      ))}
    </div>
  );
}

// ============================================
// 데이터 없을 때 빈 상태 안내
// ============================================

function EmptyState() {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "48px 24px",
        background: "#fff",
        borderRadius: 24,
        border: `1px solid ${COLORS.mist}`,
        marginBottom: 16,
      }}
    >
      <p style={{ fontSize: 32, marginBottom: 16 }}>📊</p>
      <h3
        style={{
          fontFamily: "var(--font-display, serif)",
          fontSize: 18,
          fontWeight: 700,
          color: COLORS.deep,
          marginBottom: 8,
        }}
      >
        아직 이번 주 기록이 없어요
      </h3>
      <p style={{ fontSize: 13, color: COLORS.moss, lineHeight: 1.7, marginBottom: 24 }}>
        감정을 기록하면 여기에 나만의 패턴이 나타나요.
        <br />
        오늘 첫 번째 기록을 남겨볼까요?
      </p>
      <Link
        href="/"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          height: 44,
          paddingInline: 24,
          background: COLORS.lake,
          color: COLORS.cloud,
          fontSize: 13,
          fontWeight: 600,
          borderRadius: 12,
          textDecoration: "none",
        }}
      >
        + 지금 기록하기
      </Link>
    </div>
  );
}

// ============================================
// 페이지 본체
// ============================================

export default async function DashboardPage() {
  const dashData = await fetchDashboardData();

  // AI 인사이트는 dashData 있을 때만 생성 (병렬 불필요 — dashData fetch 후 실행)
  const weeklyInsights = dashData ? await generateWeeklyInsight(dashData) : [];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: COLORS.cloud,
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      {/* ─── 내비게이션 바 ─── */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(245,247,246,0.88)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: `1px solid ${COLORS.mist}`,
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
            color: COLORS.deep,
            textDecoration: "none",
            marginRight: "auto",
          }}
        >
          Inner Tempo
        </Link>
        {[
          { href: "/", label: "홈" },
          { href: "/dashboard", label: "대시보드", active: true },
          { href: "/library", label: "라이브러리" },
          { href: "/settings", label: "설정" },
        ].map(({ href, label, active }) => (
          <Link
            key={href}
            href={href}
            style={{
              fontSize: 13,
              fontWeight: active ? 600 : 400,
              color: active ? COLORS.lake : COLORS.moss,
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

      {/* ─── 메인 컨텐츠 ─── */}
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "32px 24px 80px",
        }}
      >
        <DashboardHeader hasRealData={!!dashData} />

        {dashData ? (
          <>
            {/* ── 이번 주 스냅샷 ── */}
            <SectionLabel>이번 주 한눈에</SectionLabel>
            <WeeklySnapshots {...dashData.snapshots} />

            {/* ── AI 인사이트 ── */}
            <div style={{ marginBottom: 16 }}>
              <AiCard>
                <AiWeeklySummary insights={weeklyInsights} />
              </AiCard>
            </div>

            {/* ── 감정 흐름 + 빈도 (2열) ── */}
            <SectionLabel>감정 기록</SectionLabel>
            <div
              style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12, marginBottom: 12 }}
            >
              <DashCard>
                <MoodFlowChart data={dashData.flowData} dateRange={dashData.dateRange} />
              </DashCard>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <DashCard>
                  <MoodFrequency data={dashData.frequencyData} />
                </DashCard>
                <DashCard>
                  <ChangeTracker />
                </DashCard>
              </div>
            </div>

            {/* ── 컨디션 상관관계 ── */}
            <SectionLabel style={{ marginTop: 24 }}>컨디션 상관관계</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12, marginBottom: 12 }}>
              <DashCard>
                <ConditionOverlay data={dashData.conditionData} />
              </DashCard>
            </div>

            {/* ── 요일 × 시간대 히트맵 ── */}
            <SectionLabel style={{ marginTop: 24 }}>시간대별 감정 패턴</SectionLabel>
            <DashCard>
              <WeeklyHeatmap data={dashData.heatmapData} />
            </DashCard>
          </>
        ) : (
          <EmptyState />
        )}

        <p
          style={{
            textAlign: "center",
            fontSize: 12,
            color: COLORS.pond,
            marginTop: 40,
            lineHeight: 1.7,
          }}
        >
          데이터가 쌓일수록 더 정확한 패턴을 발견할 수 있어요.
          <br />
          매일 조금씩, 나를 알아가는 시간이에요.
        </p>
      </main>
    </div>
  );
}
