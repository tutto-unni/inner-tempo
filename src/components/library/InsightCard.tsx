"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { InsightContent } from "@/types/insight";

// ── 컬러 팔레트 ──────────────────────────────────────────
const C = {
  cloud: "#F5F7F6",
  mist:  "#E0EBE7",
  pond:  "#B5CFC5",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
};

const TYPE_LABEL: Record<InsightContent["type"], string> = {
  blog: "아티클",
  card: "카드",
};

const CATEGORY_COLOR: Record<string, string> = {
  "정서 인식·조절":   C.lake,
  "생각과 해석":      "#6B8FAA",
  "몸과 마음":        "#8A9E7B",
  "자기관계·자기연민": "#A07BA3",
  "관계와 경계":      "#AA8A6B",
  "회복과 쉼":        C.moss,
};

// ── 추천 배지 ────────────────────────────────────────────

function RecommendedBadge() {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -6, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          background: `linear-gradient(135deg, ${C.lake} 0%, #3D6B5C 100%)`,
          color: "#fff",
          fontSize: 11,
          fontWeight: 700,
          padding: "4px 12px",
          borderRadius: 20,
          marginBottom: 12,
          letterSpacing: "0.02em",
          boxShadow: `0 2px 10px rgba(74,122,107,0.30)`,
        }}
      >
        <motion.span
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
          style={{ display: "inline-block", fontSize: 12 }}
        >
          ✦
        </motion.span>
        지금 당신에게 필요한 글이에요
      </motion.div>
    </AnimatePresence>
  );
}

// ── 메인 카드 컴포넌트 ───────────────────────────────────

interface InsightCardProps {
  insight: InsightContent;
  isRecommended?: boolean;
}

export default function InsightCard({ insight, isRecommended = false }: InsightCardProps) {
  const [hovered, setHovered] = useState(false);
  const accentColor = CATEGORY_COLOR[insight.category] ?? C.moss;

  // 추천 카드의 글로우 효과 — 호버 시 더 강하게
  const glowShadow = isRecommended
    ? hovered
      ? `0 8px 32px rgba(45,74,64,0.14), 0 0 0 2px ${C.pond}, 0 0 20px rgba(74,122,107,0.20)`
      : `0 4px 20px rgba(45,74,64,0.10), 0 0 0 1.5px ${C.pond}, 0 0 12px rgba(74,122,107,0.12)`
    : hovered
      ? "0 8px 32px rgba(45,74,64,0.12)"
      : "0 2px 12px rgba(45,74,64,0.06)";

  const borderColor = isRecommended
    ? C.pond
    : hovered
      ? C.pond
      : C.mist;

  return (
    <Link
      href={`/library/${insight.id}`}
      style={{ textDecoration: "none", display: "block" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <article
        style={{
          background: "#fff",
          borderRadius: 20,
          border: `1.5px solid ${borderColor}`,
          padding: isRecommended ? "20px 24px 24px" : "24px",
          boxShadow: glowShadow,
          transform: hovered ? "translateY(-3px)" : "translateY(0)",
          transition: "all 0.24s ease",
          cursor: "pointer",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* 추천 카드 배경 강조 — 상단 그라데이션 */}
        {isRecommended && (
          <div
            style={{
              position: "absolute",
              top: 0, left: 0, right: 0,
              height: 3,
              background: `linear-gradient(90deg, ${C.lake}, ${C.pond}, ${C.lake})`,
              backgroundSize: "200% 100%",
              animation: "gradientSlide 3s ease infinite",
            }}
          />
        )}

        {/* 추천 배지 */}
        {isRecommended && <RecommendedBadge />}

        {/* 상단 메타 */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "#fff",
              background: accentColor,
              padding: "3px 9px",
              borderRadius: 20,
              letterSpacing: "0.02em",
            }}
          >
            {insight.category}
          </span>
          <span style={{ fontSize: 11, color: C.moss, marginLeft: "auto" }}>
            {TYPE_LABEL[insight.type]} · {insight.read_time_min}분
          </span>
        </div>

        {/* 제목 */}
        <h3
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: C.deep,
            lineHeight: 1.45,
            marginBottom: 10,
            fontFamily: "var(--font-display, serif)",
          }}
        >
          {insight.title}
        </h3>

        {/* 하이라이트 */}
        <p
          style={{
            fontSize: 13,
            color: C.moss,
            lineHeight: 1.65,
            flex: 1,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {insight.highlight}
        </p>

        {/* 태그 */}
        {insight.tags.length > 0 && (
          <div style={{ display: "flex", gap: 6, marginTop: 16, flexWrap: "wrap" }}>
            {insight.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                style={{
                  fontSize: 11,
                  color: C.moss,
                  background: C.cloud,
                  border: `1px solid ${C.mist}`,
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* 읽기 화살표 */}
        <div
          style={{
            marginTop: 16,
            display: "flex",
            alignItems: "center",
            gap: 4,
            color: hovered ? C.lake : isRecommended ? C.lake : C.pond,
            fontSize: 12,
            fontWeight: 600,
            transition: "color 0.2s",
          }}
        >
          읽기
          <span
            style={{
              fontSize: 14,
              transform: hovered ? "translateX(3px)" : "none",
              transition: "transform 0.2s",
            }}
          >
            →
          </span>
        </div>
      </article>

      {/* 그라데이션 슬라이드 CSS 애니메이션 */}
      {isRecommended && (
        <style>{`
          @keyframes gradientSlide {
            0%   { background-position: 0% 50%; }
            50%  { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}</style>
      )}
    </Link>
  );
}
