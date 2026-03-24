import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getAllInsights, getAllCategories } from "@/lib/insights";
import { getRecommendedCategories } from "@/lib/recommendations";
import InsightCard from "@/components/library/InsightCard";
import CategoryChips from "@/components/library/CategoryChips";
import type { InsightCategory } from "@/types/insight";

export const metadata: Metadata = {
  title: "인사이트 라이브러리 — Inner Tempo",
  description: "정서, 생각, 몸, 관계에 관한 심리학 기반 콘텐츠를 만나보세요.",
};

// ── 컬러 팔레트 ──────────────────────────────────────────
const C = {
  cloud: "#F5F7F6",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
};

// ── 네비게이션 (페이지별 active 표시) ────────────────────

function NavBar({ activePath }: { activePath: string }) {
  const links = [
    { href: "/",          label: "홈" },
    { href: "/dashboard", label: "대시보드" },
    { href: "/library",   label: "라이브러리" },
    { href: "/settings",  label: "설정" },
  ];
  return (
    <nav
      style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(245,247,246,0.88)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.mist}`,
        height: 56,
        display: "flex", alignItems: "center",
        paddingInline: 24, gap: 4,
      }}
    >
      <Link
        href="/"
        style={{
          fontFamily: "var(--font-display, serif)",
          fontSize: 15, fontWeight: 700, color: C.deep,
          marginRight: "auto", textDecoration: "none",
        }}
      >
        Inner Tempo
      </Link>
      {links.map(({ href, label }) => {
        const active = href === activePath;
        return (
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
              background: active ? "rgba(74,122,107,0.08)" : "transparent",
            }}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// ── 메인 페이지 ──────────────────────────────────────────

interface LibraryPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const sp = await searchParams;
  const categories = getAllCategories();

  // URL 파라미터 검증
  const selectedCategory: InsightCategory | null =
    sp.category && categories.includes(sp.category as InsightCategory)
      ? (sp.category as InsightCategory)
      : null;

  // 추천 카테고리 (병렬 실행 — 실패해도 빈 배열로 폴백)
  const [insights, recommendedCategories] = await Promise.all([
    Promise.resolve(getAllInsights(selectedCategory ?? undefined)),
    getRecommendedCategories(),
  ]);

  const recommendedSet = new Set(recommendedCategories);
  const hasRecommendations = recommendedCategories.length > 0 && !selectedCategory;

  // 추천 카드 / 일반 카드 분리 (필터 선택 시에는 구분 없이 표시)
  const recommendedInsights = hasRecommendations
    ? insights.filter((i) => recommendedSet.has(i.category))
    : [];
  const otherInsights = hasRecommendations
    ? insights.filter((i) => !recommendedSet.has(i.category))
    : insights;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cloud,
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      <NavBar activePath="/library" />

      <main style={{ maxWidth: 960, margin: "0 auto", padding: "48px 24px 80px" }}>

        {/* ── 헤더 ── */}
        <header style={{ marginBottom: 40 }}>
          <p style={{
            fontSize: 11, fontWeight: 600, color: C.moss,
            textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 8,
          }}>
            인사이트 라이브러리
          </p>
          <h1 style={{
            fontFamily: "var(--font-display, serif)",
            fontSize: 28, fontWeight: 700, color: C.deep,
            lineHeight: 1.35, marginBottom: 12,
          }}>
            나를 이해하는 작은 조각들
          </h1>
          <p style={{ fontSize: 15, color: C.moss, lineHeight: 1.6, maxWidth: 520 }}>
            심리학과 신경과학을 바탕으로 한 짧은 글들. 감정, 생각, 몸, 관계에 대해 함께 알아가요.
          </p>
        </header>

        {/* ── 카테고리 필터 ── */}
        <section style={{ marginBottom: 36 }}>
          <Suspense fallback={
            <div style={{ height: 40, background: C.mist, borderRadius: 20, width: 300 }} />
          }>
            <CategoryChips categories={categories} selected={selectedCategory} />
          </Suspense>
        </section>

        {/* ── AI 개인화 추천 섹션 ── */}
        {hasRecommendations && recommendedInsights.length > 0 && (
          <section style={{ marginBottom: 52 }}>
            {/* 섹션 헤더 */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <div
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  background: `linear-gradient(135deg, ${C.lake} 0%, #3D6B5C 100%)`,
                  color: "#fff",
                  padding: "5px 14px",
                  borderRadius: 20,
                  fontSize: 12, fontWeight: 600,
                }}
              >
                ✦ AI 개인화 추천
              </div>
              <p style={{ fontSize: 12, color: C.moss }}>
                최근 감정 기록을 바탕으로 선별했어요
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: 20,
              }}
            >
              {recommendedInsights.map((insight) => (
                <InsightCard
                  key={insight.id}
                  insight={insight}
                  isRecommended
                />
              ))}
            </div>
          </section>
        )}

        {/* ── 전체 인사이트 ── */}
        <section>
          {hasRecommendations && otherInsights.length > 0 && (
            <h2
              style={{
                fontSize: 14, fontWeight: 600, color: C.moss,
                marginBottom: 20,
              }}
            >
              다른 인사이트
            </h2>
          )}

          {/* 인사이트 카운트 */}
          {!hasRecommendations && (
            <p style={{ fontSize: 12, color: C.pond, marginBottom: 24 }}>
              {selectedCategory ? `'${selectedCategory}' 카테고리의 ` : "전체 "}
              <strong style={{ color: C.moss }}>{insights.length}</strong>개의 인사이트
            </p>
          )}

          {otherInsights.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: 20,
              }}
            >
              {otherInsights.map((insight) => (
                <InsightCard
                  key={insight.id}
                  insight={insight}
                  isRecommended={recommendedSet.has(insight.category) && !!selectedCategory}
                />
              ))}
            </div>
          ) : !hasRecommendations ? (
            <div style={{ textAlign: "center", padding: "80px 24px", color: C.moss }}>
              <p style={{ fontSize: 32, marginBottom: 12 }}>🌿</p>
              <p style={{ fontSize: 15 }}>이 카테고리에 아직 콘텐츠가 없어요.</p>
            </div>
          ) : null}
        </section>

      </main>
    </div>
  );
}
