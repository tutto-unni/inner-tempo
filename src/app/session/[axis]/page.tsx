import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import SessionChat from "@/components/session/SessionChat";
import { AXIS_LABELS, AXIS_ICONS } from "@/types/session";
import type { Axis } from "@/types/session";
import type { PrimaryMood } from "@/types/mood";
import type { SessionContext } from "@/lib/ai";

// ============================================
// 타입 & 상수
// ============================================

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

const VALID_AXES: Axis[] = [
  "emotion_regulation",
  "thought_reframe",
  "body_mind",
  "self_compassion",
];

const AXIS_SUBTITLE: Record<Axis, string> = {
  emotion_regulation: "감정을 알아차리고, 호흡으로 스스로를 진정시켜요",
  thought_reframe: "생각을 꺼내 정리하고, 나를 지켜주는 해석을 찾아요",
  body_mind: "몸이 보내는 신호를 듣고, 안전감을 되찾아요",
  self_compassion: "나와 나 사이의 관계를 돌보고, 스스로에게 다정해져요",
};

const AXIS_STEP_COUNT: Record<Axis, number> = {
  emotion_regulation: 5,
  thought_reframe: 5,
  body_mind: 5,
  self_compassion: 5,
};

// ============================================
// Metadata
// ============================================

export async function generateMetadata({
  params,
}: {
  params: Promise<{ axis: string }>;
}): Promise<Metadata> {
  const { axis } = await params;
  const label =
    AXIS_LABELS[axis as Axis] ?? "AI 가이드 세션";
  return { title: `${label} — Inner Tempo` };
}

// ============================================
// SearchParams 파싱 헬퍼
// ============================================

const VALID_MOODS: PrimaryMood[] = [
  "anxious", "low", "sad", "irritated", "exhausted", "complex",
  "flat", "normal",
  "okay", "peaceful", "satisfied", "happy",
];

function parseMoods(raw: string | undefined): PrimaryMood[] {
  if (!raw) return ["okay"];
  const parsed = raw.split(",").filter((v): v is PrimaryMood =>
    VALID_MOODS.includes(v as PrimaryMood)
  );
  return parsed.length > 0 ? parsed : ["okay"];
}

function parseNumber(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return isNaN(n) ? fallback : n;
}

// ============================================
// 페이지 헤더
// ============================================

function SessionHeader({ axis }: { axis: Axis }) {
  return (
    <div
      style={{
        background: "rgba(245,247,246,0.88)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.mist}`,
        padding: "0 24px",
        height: 56,
        display: "flex",
        alignItems: "center",
        gap: 10,
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
    >
      <Link
        href="/"
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          border: `1.5px solid ${C.mist}`,
          background: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 14,
          color: C.moss,
          textDecoration: "none",
          flexShrink: 0,
        }}
      >
        ←
      </Link>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: C.moss,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            lineHeight: 1,
            marginBottom: 2,
          }}
        >
          AI 가이드 세션
        </p>
        <p
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: C.deep,
            lineHeight: 1,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {AXIS_ICONS[axis]} {AXIS_LABELS[axis]}
        </p>
      </div>

      <div
        style={{
          fontSize: 10,
          color: C.pond,
          flexShrink: 0,
          textAlign: "right",
        }}
      >
        약 {AXIS_STEP_COUNT[axis] * 2}분
      </div>
    </div>
  );
}

// ============================================
// 세션 소개 카드 (인라인, 채팅 위에 표시)
// ============================================

function SessionIntroCard({ axis }: { axis: Axis }) {
  return (
    <div
      style={{
        background: C.mist,
        borderRadius: 16,
        padding: "20px",
        marginBottom: 20,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}
      >
        <span style={{ fontSize: 24 }}>{AXIS_ICONS[axis]}</span>
        <div>
          <p
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: C.lake,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              marginBottom: 2,
            }}
          >
            오늘의 세션
          </p>
          <p
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 16,
              fontWeight: 700,
              color: C.deep,
            }}
          >
            {AXIS_LABELS[axis]}
          </p>
        </div>
      </div>
      <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.65 }}>
        {AXIS_SUBTITLE[axis]}
      </p>
      <div
        style={{
          display: "flex",
          gap: 16,
          marginTop: 14,
          paddingTop: 14,
          borderTop: `1px solid ${C.pond}44`,
        }}
      >
        {[
          { icon: "🃏", label: `${AXIS_STEP_COUNT[axis]}단계` },
          { icon: "⏱", label: "약 10분" },
          { icon: "⏩", label: "언제든 건너뛰기 가능" },
        ].map((item) => (
          <div
            key={item.label}
            style={{ display: "flex", alignItems: "center", gap: 4 }}
          >
            <span style={{ fontSize: 12 }}>{item.icon}</span>
            <span style={{ fontSize: 11, color: C.moss }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// 페이지
// ============================================

export default async function SessionPage({
  params,
  searchParams,
}: {
  params: Promise<{ axis: string }>;
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const { axis } = await params;
  const sp = await searchParams;

  if (!VALID_AXES.includes(axis as Axis)) {
    notFound();
  }

  const validAxis = axis as Axis;
  const moodEntryId = sp.mood_entry_id ?? "";

  // URL 쿼리에서 컨텍스트 복원
  const context: SessionContext = {
    axis: validAxis,
    moods: parseMoods(sp.moods),
    intensity: parseNumber(sp.intensity, 5),
    journal: sp.journal ?? undefined,
    sleepHours: sp.sleep_hours ? parseNumber(sp.sleep_hours, 0) : undefined,
    fatigue: sp.fatigue ? parseNumber(sp.fatigue, 0) : undefined,
    caffeine: sp.caffeine ? parseNumber(sp.caffeine, 0) : undefined,
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.cloud,
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--font-body, 'Pretendard', -apple-system, sans-serif)",
      }}
    >
      <SessionHeader axis={validAxis} />

      <main
        style={{
          flex: 1,
          maxWidth: 480,
          width: "100%",
          margin: "0 auto",
          padding: "24px 20px 32px",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <SessionIntroCard axis={validAxis} />

        {/* SessionChat은 클라이언트 컴포넌트 */}
        <div style={{ flex: 1, minHeight: 0 }}>
          <SessionChat axis={validAxis} context={context} moodEntryId={moodEntryId} />
        </div>
      </main>
    </div>
  );
}
