import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getInsightById, getRelatedInsights, getAllInsights } from "@/lib/insights";
import MarkdownRenderer from "@/components/library/MarkdownRenderer";
import InsightCard from "@/components/library/InsightCard";
import { CATEGORY_AXIS_MAP } from "@/types/insight";
import { AXIS_LABELS, AXIS_ICONS } from "@/types/session";

// ── 컬러 팔레트 ──────────────────────────────────────────
const C = {
  cloud: "#F5F7F6",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
};

// ── 정적 경로 생성 ───────────────────────────────────────

export async function generateStaticParams() {
  return getAllInsights().map((i) => ({ id: i.id }));
}

// ── 메타데이터 동적 생성 ─────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const insight = getInsightById(id);
  if (!insight) return { title: "Not Found" };

  return {
    title: `${insight.title} — Inner Tempo`,
    description: insight.highlight,
  };
}

// ── 네비게이션 ───────────────────────────────────────────

function NavBar() {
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
      {[
        { href: "/",          label: "홈" },
        { href: "/dashboard", label: "대시보드" },
        { href: "/library",   label: "라이브러리" },
      ].map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          style={{
            fontSize: 13, fontWeight: 400, color: C.moss,
            textDecoration: "none", padding: "6px 12px", borderRadius: 8,
          }}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

// ── 상세 페이지 ──────────────────────────────────────────

export default async function InsightDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const insight = getInsightById(id);

  if (!insight) notFound();

  const related = getRelatedInsights(insight);
  const linkedAxis = insight.axis ?? CATEGORY_AXIS_MAP[insight.category];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cloud,
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      <NavBar />

      {/* ── 뒤로가기 ── */}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "24px 24px 0" }}>
        <Link
          href="/library"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            color: C.moss,
            textDecoration: "none",
            padding: "6px 12px 6px 8px",
            borderRadius: 8,
            border: `1px solid ${C.mist}`,
            background: "#fff",
          }}
        >
          ← 라이브러리로
        </Link>
      </div>

      <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 24px 80px" }}>

        {/* ── 아티클 헤더 ── */}
        <header
          style={{
            background: "#fff",
            borderRadius: 20,
            border: `1px solid ${C.mist}`,
            padding: "36px 40px",
            marginBottom: 32,
            boxShadow: "0 2px 16px rgba(45,74,64,0.06)",
          }}
        >
          {/* 카테고리 + 읽기 시간 */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <Link
              href={`/library?category=${encodeURIComponent(insight.category)}`}
              style={{
                fontSize: 12, fontWeight: 600,
                color: C.lake,
                background: "rgba(74,122,107,0.1)",
                padding: "4px 12px",
                borderRadius: 20,
                textDecoration: "none",
              }}
            >
              {insight.category}
            </Link>
            <span style={{ fontSize: 12, color: C.pond }}>
              {insight.type === "blog" ? "아티클" : "카드"} · {insight.read_time_min}분 읽기
            </span>
          </div>

          {/* 제목 */}
          <h1
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 26,
              fontWeight: 700,
              color: C.deep,
              lineHeight: 1.4,
              marginBottom: 16,
            }}
          >
            {insight.title}
          </h1>

          {/* 하이라이트 인용 */}
          <blockquote
            style={{
              borderLeft: `3px solid ${C.pond}`,
              paddingLeft: 16,
              margin: 0,
              color: C.moss,
              fontSize: 15,
              lineHeight: 1.7,
              fontStyle: "italic",
            }}
          >
            {insight.highlight}
          </blockquote>

          {/* 태그 */}
          {insight.tags.length > 0 && (
            <div style={{ display: "flex", gap: 6, marginTop: 20, flexWrap: "wrap" }}>
              {insight.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 11,
                    color: C.moss,
                    background: C.cloud,
                    border: `1px solid ${C.mist}`,
                    padding: "3px 10px",
                    borderRadius: 12,
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* ── 본문 (prose) ── */}
        <article
          style={{
            background: "#fff",
            borderRadius: 20,
            border: `1px solid ${C.mist}`,
            padding: "36px 40px",
            marginBottom: 32,
            boxShadow: "0 2px 16px rgba(45,74,64,0.06)",
          }}
        >
          <MarkdownRenderer content={insight.body} />
        </article>

        {/* ── 관련 세션 시작하기 CTA ── */}
        {linkedAxis && (
          <section
            style={{
              background: `linear-gradient(135deg, ${C.lake} 0%, #3D6B5C 100%)`,
              borderRadius: 20,
              padding: "32px 36px",
              marginBottom: 48,
              color: "#fff",
            }}
          >
            <p style={{ fontSize: 12, fontWeight: 600, opacity: 0.7, marginBottom: 8, letterSpacing: "0.08em" }}>
              관련 세션
            </p>
            <h2
              style={{
                fontFamily: "var(--font-display, serif)",
                fontSize: 20, fontWeight: 700,
                marginBottom: 8, lineHeight: 1.4,
              }}
            >
              {AXIS_ICONS[linkedAxis]} {AXIS_LABELS[linkedAxis]}
            </h2>
            <p style={{ fontSize: 14, opacity: 0.85, lineHeight: 1.6, marginBottom: 24 }}>
              이 글의 내용을 AI 가이드 세션으로 직접 경험해 보세요.
              감정을 기록하고 나에게 맞는 활동으로 연결됩니다.
            </p>
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontSize: 14,
                fontWeight: 600,
                color: C.deep,
                background: "#fff",
                padding: "12px 24px",
                borderRadius: 12,
                textDecoration: "none",
                boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
              }}
            >
              오늘의 감정 기록하기 →
            </Link>
          </section>
        )}

        {/* ── 관련 인사이트 ── */}
        {related.length > 0 && (
          <section>
            <h2
              style={{
                fontFamily: "var(--font-display, serif)",
                fontSize: 18, fontWeight: 700,
                color: C.deep, marginBottom: 20,
              }}
            >
              같은 카테고리의 다른 글
            </h2>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                gap: 16,
              }}
            >
              {related.map((rel) => (
                <InsightCard key={rel.id} insight={rel} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
