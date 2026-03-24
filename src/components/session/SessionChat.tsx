"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useTransition,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import BreathingExercise from "./BreathingExercise";
import {
  createSessionEntry,
  completeSessionEntry,
} from "@/app/actions/session";
import type { ChatMessage, SessionContext, SessionDepth } from "@/lib/ai";
import type { BreathingResult } from "./BreathingExercise";
import type { Axis } from "@/types/session";
import { AXIS_LABELS, AXIS_ICONS } from "@/types/session";
import type { PrimaryMood } from "@/types/mood";

// ============================================
// 상수 & 유틸
// ============================================

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

const SESSION_COMPLETE_TAG = "[SESSION_COMPLETE]";
const MAX_TURNS = 8;

/** 이 감정 목록에 포함되면 호흡 연습을 제안 */
const HIGH_AROUSAL_MOODS: PrimaryMood[] = [
  "anxious", "irritated", "complex", "exhausted",
];

function cleanMessage(text: string) {
  return text.replace(SESSION_COMPLETE_TAG, "").trim();
}

/**
 * AI 응답을 말풍선 단위 배열로 분리한다.
 *
 * 각 줄이 "..." 또는 일반 문장이어도 줄바꿈 기준으로 나누고,
 * 줄 양 끝의 큰따옴표(" ")를 제거한다.
 * — 빈 줄은 건너뜀.
 */
function splitIntoBubbles(text: string): string[] {
  const lines = text
    .split("\n")
    .map((l) => l.trim().replace(/^[""]|[""]$/g, "").trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : [text.trim()];
}

// ============================================
// 소컴포넌트: 말풍선
// ============================================

function Bubble({
  role,
  content,
  isStreaming,
}: {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}) {
  const isAI = role === "assistant";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      style={{
        display: "flex",
        justifyContent: isAI ? "flex-start" : "flex-end",
        marginBottom: 12,
      }}
    >
      {isAI && (
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: "50%",
            background: C.lake,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            flexShrink: 0,
            marginRight: 8,
            marginTop: 2,
          }}
        >
          ✦
        </div>
      )}
      <div
        style={{
          maxWidth: "78%",
          padding: "12px 16px",
          borderRadius: isAI ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
          background: isAI ? "#fff" : C.lake,
          border: isAI ? `1px solid ${C.mist}` : "none",
          color: isAI ? C.deep : C.cloud,
          fontSize: 14,
          lineHeight: 1.7,
          boxShadow: isAI
            ? "0 1px 8px rgba(45,74,64,0.06)"
            : "0 2px 12px rgba(74,122,107,0.20)",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {content}
        {isStreaming && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.6, repeat: Infinity }}
            style={{
              display: "inline-block",
              width: 2,
              height: 14,
              background: C.moss,
              marginLeft: 2,
              verticalAlign: "middle",
              borderRadius: 1,
            }}
          />
        )}
      </div>
    </motion.div>
  );
}

// ============================================
// 소컴포넌트: 대화 깊이 선택
// ============================================

const DEPTH_OPTIONS: { key: SessionDepth; label: string; desc: string }[] = [
  { key: "light",  label: "가볍게 보기",       desc: "2문장 이내 · 해석 없이" },
  { key: "medium", label: "조금 더 정리하기",  desc: "현재 상태 중심 탐색" },
  { key: "deep",   label: "천천히 깊게 보기",  desc: "패턴 이해 · 여유 있게" },
];

function DepthSelector({ onSelect }: { onSelect: (d: SessionDepth) => void }) {
  const [hovered, setHovered] = useState<SessionDepth | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={{ padding: "8px 4px" }}
    >
      <p
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: C.deep,
          marginBottom: 4,
          fontFamily: "var(--font-display, serif)",
        }}
      >
        오늘 어떤 방식으로 이야기할까요?
      </p>
      <p style={{ fontSize: 12, color: C.moss, marginBottom: 16 }}>
        언제든 바꿀 수 있어요
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {DEPTH_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            onClick={() => onSelect(opt.key)}
            onMouseEnter={() => setHovered(opt.key)}
            onMouseLeave={() => setHovered(null)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              borderRadius: 14,
              border: `1.5px solid ${hovered === opt.key ? C.lake : C.mist}`,
              background: hovered === opt.key ? C.mist : "#fff",
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.15s",
            }}
          >
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: C.deep, margin: 0 }}>
                {opt.label}
              </p>
              <p style={{ fontSize: 11, color: C.moss, margin: "2px 0 0" }}>
                {opt.desc}
              </p>
            </div>
            {opt.key === "light" && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: C.lake,
                  background: C.mist,
                  borderRadius: 8,
                  padding: "2px 8px",
                }}
              >
                기본
              </span>
            )}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ============================================
// 소컴포넌트: 세션 완료 카드
// ============================================

function SessionCompleteCard({
  intensityBefore,
  intensityAfter,
  onFinish,
}: {
  intensityBefore: number;
  intensityAfter: number;
  onFinish: () => void;
}) {
  const diff = intensityBefore - intensityAfter;
  const improved = diff > 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      style={{
        background: C.mist,
        borderRadius: 20,
        padding: "28px 24px",
        textAlign: "center",
        marginTop: 16,
      }}
    >
      <span style={{ fontSize: 36 }}>🌿</span>
      <h3
        style={{
          fontFamily: "var(--font-display, serif)",
          fontSize: 18,
          fontWeight: 700,
          color: C.deep,
          marginTop: 12,
          marginBottom: 8,
        }}
      >
        세션을 마쳤어요
      </h3>
      <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.7, marginBottom: 20 }}>
        {improved
          ? `감정 강도가 ${diff}점 낮아졌어요. 오늘 연습한 것만으로도 충분합니다.`
          : "숫자보다 중요한 건, 오늘 자신을 돌보는 시간을 가졌다는 사실이에요."}
      </p>

      {/* 강도 변화 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 24,
              fontWeight: 700,
              color: C.pond,
            }}
          >
            {intensityBefore}
          </p>
          <p style={{ fontSize: 10, color: C.pond }}>세션 전</p>
        </div>
        <span style={{ fontSize: 18, color: C.pond }}>→</span>
        <div style={{ textAlign: "center" }}>
          <p
            style={{
              fontFamily: "var(--font-display, serif)",
              fontSize: 24,
              fontWeight: 700,
              color: improved ? C.lake : C.pond,
            }}
          >
            {intensityAfter}
          </p>
          <p style={{ fontSize: 10, color: C.moss }}>세션 후</p>
        </div>
      </div>

      <button
        onClick={onFinish}
        style={{
          width: "100%",
          height: 48,
          borderRadius: 12,
          border: "none",
          background: C.lake,
          color: C.cloud,
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        대시보드로 돌아가기
      </button>
    </motion.div>
  );
}

// ============================================
// 메인 컴포넌트: SessionChat
// ============================================

interface SessionChatProps {
  axis: Axis;
  context: SessionContext;
  /** mood_entries DB row ID — DB 저장 시 사용 */
  moodEntryId?: string;
}

type SessionPhase =
  | "depth"      // 대화 깊이 선택 (항상 첫 단계)
  | "breathing"  // 고강도 감정일 때만 표시
  | "chatting"
  | "rating"     // 세션 후 강도 재평가
  | "complete";

export default function SessionChat({ axis, context, moodEntryId }: SessionChatProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [phase, setPhase] = useState<SessionPhase>("depth");
  const [depthLevel, setDepthLevel] = useState<SessionDepth>("light");
  const [breathingResult, setBreathingResult] = useState<BreathingResult | undefined>(
    undefined
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [turnCount, setTurnCount] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [intensityAfter, setIntensityAfter] = useState(context.intensity);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSessionComplete, setIsSessionComplete] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // ── 스크롤 하단 고정 ──
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  // ── depth 선택 완료 → 다음 단계 결정 ──
  function handleDepthSelect(d: SessionDepth) {
    setDepthLevel(d);
    const needsBreathing = context.moods.some((m) =>
      HIGH_AROUSAL_MOODS.includes(m)
    );
    setPhase(needsBreathing ? "breathing" : "chatting");
  }

  // ── 호흡 완료 → 채팅 진입 ──
  function handleBreathingComplete(result: BreathingResult) {
    setBreathingResult(result);
    setPhase("chatting");
  }

  // ── 세션 엔트리 생성 ──
  useEffect(() => {
    if (phase !== "chatting") return;
    startTransition(async () => {
      const result = await createSessionEntry(
        moodEntryId ?? "",
        axis,
        context.intensity
      );
      if (result.ok) setSessionId(result.sessionId);
    });
  }, [phase, axis, context, moodEntryId]);

  // ── 첫 번째 AI 메시지 (챗 단계 진입 시) ──
  useEffect(() => {
    if (phase === "chatting" && messages.length === 0) {
      fetchAIResponse([], true);
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── AI 스트리밍 호출 ──
  const fetchAIResponse = useCallback(
    async (currentMessages: ChatMessage[], isFirstTurn = false) => {
      setIsStreaming(true);
      setStreamingContent("");
      setErrorMsg(null);

      abortRef.current = new AbortController();

      try {
        const mergedContext: SessionContext = {
          ...context,
          depth: depthLevel,
          breathingResult,
        };

        const res = await fetch("/api/session/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: currentMessages,
            context: mergedContext,
            isFirstTurn,
          }),
          signal: abortRef.current.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error("AI 응답을 받지 못했어요.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          accumulated += chunk;
          setStreamingContent(accumulated);
        }

        // 스트리밍 완료 → 메시지 배열에 추가
        const cleaned = cleanMessage(accumulated);
        const newMessages: ChatMessage[] = isFirstTurn
          ? [{ role: "assistant", content: cleaned }]
          : [...currentMessages, { role: "assistant", content: cleaned }];

        setMessages(newMessages);
        setStreamingContent("");

        // SESSION_COMPLETE 태그 감지
        if (accumulated.includes(SESSION_COMPLETE_TAG)) {
          setIsSessionComplete(true);
          setPhase("rating");
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setErrorMsg("AI 응답 중 오류가 발생했어요. 다시 시도해 주세요.");
      } finally {
        setIsStreaming(false);
      }
    },
    [context, depthLevel, breathingResult]
  );

  // ── 사용자 메시지 전송 ──
  function handleSend() {
    const text = inputValue.trim();
    if (!text || isStreaming || isPending) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInputValue("");
    setTurnCount((n) => n + 1);

    // 최대 턴 초과 시 강제 종료
    if (turnCount + 1 >= MAX_TURNS) {
      setIsSessionComplete(true);
      setPhase("rating");
      return;
    }

    fetchAIResponse(updated);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // ── 세션 완료 처리 ──
  async function handleFinish() {
    if (!sessionId) {
      router.push("/dashboard");
      return;
    }

    startTransition(async () => {
      await completeSessionEntry(sessionId, intensityAfter, messages, context);
      router.push("/dashboard");
    });
  }

  // ============================================
  // 렌더
  // ============================================

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
      }}
    >
      {/* ── depth 선택 단계 ── */}
      {phase === "depth" && (
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 4px" }}>
          <DepthSelector onSelect={handleDepthSelect} />
        </div>
      )}

      {/* ── 호흡 단계 (고강도 감정에만) ── */}
      {phase === "breathing" && (
        <BreathingExercise
          onComplete={handleBreathingComplete}
          onSkip={() => setPhase("chatting")}
        />
      )}

      {/* ── 채팅 단계 ── */}
      {(phase === "chatting" || phase === "rating") && (
        <>
          {/* 메시지 스크롤 영역 */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "20px 4px",
              display: "flex",
              flexDirection: "column",
              minHeight: 0,
            }}
          >
            <AnimatePresence initial={false}>
              {messages.map((m, i) =>
                m.role === "assistant" ? (
                  // AI 메시지 — 줄 단위로 분리해 말풍선을 여러 개 표시
                  splitIntoBubbles(m.content).map((part, j) => (
                    <Bubble key={`${i}-${j}`} role="assistant" content={part} />
                  ))
                ) : (
                  <Bubble key={i} role="user" content={m.content} />
                )
              )}
            </AnimatePresence>

            {/* 스트리밍 중인 AI 메시지 — 완성 전이므로 하나의 말풍선으로 표시 */}
            {isStreaming && streamingContent && (
              <Bubble
                role="assistant"
                content={streamingContent.replace(/^[""]|[""]$/g, "").trim()}
                isStreaming
              />
            )}

            {/* 로딩 점점점 */}
            {isStreaming && !streamingContent && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  paddingLeft: 36,
                  marginBottom: 12,
                }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    animate={{ y: [0, -5, 0] }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.15,
                    }}
                    style={{
                      display: "inline-block",
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: C.pond,
                    }}
                  />
                ))}
              </motion.div>
            )}

            {/* 에러 메시지 */}
            {errorMsg && (
              <p style={{ fontSize: 12, color: "#D9534F", textAlign: "center", marginTop: 8 }}>
                ⚠ {errorMsg}
              </p>
            )}

            {/* 세션 후 강도 평가 */}
            {phase === "rating" && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: "20px",
                  margin: "8px 0",
                  border: `1px solid ${C.mist}`,
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-display, serif)",
                    fontSize: 15,
                    color: C.deep,
                    marginBottom: 16,
                    lineHeight: 1.5,
                  }}
                >
                  지금 감정 강도는 어느 정도인가요?
                </p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <button
                      key={n}
                      onClick={() => setIntensityAfter(n)}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        border:
                          intensityAfter === n
                            ? `2px solid ${C.lake}`
                            : `1.5px solid ${C.mist}`,
                        background: intensityAfter === n ? C.lake : "#fff",
                        color: intensityAfter === n ? C.cloud : C.deep,
                        fontSize: 13,
                        fontWeight: intensityAfter === n ? 700 : 400,
                        cursor: "pointer",
                        transition: "all 0.15s",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handleFinish}
                  disabled={isPending}
                  style={{
                    width: "100%",
                    height: 48,
                    borderRadius: 12,
                    border: "none",
                    background: isPending ? C.pond : C.lake,
                    color: C.cloud,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: isPending ? "not-allowed" : "pointer",
                    marginTop: 16,
                    transition: "background 0.2s",
                  }}
                >
                  {isPending ? "저장 중…" : "세션 마무리하기"}
                </button>
              </motion.div>
            )}
          </div>

          {/* ── 입력창 (채팅 중에만) ── */}
          {phase === "chatting" && (
            <div
              style={{
                borderTop: `1px solid ${C.mist}`,
                paddingTop: 12,
                display: "flex",
                gap: 8,
                alignItems: "flex-end",
              }}
            >
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="답변을 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)"
                disabled={isStreaming}
                rows={2}
                style={{
                  flex: 1,
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: `1.5px solid ${C.mist}`,
                  background: "#fff",
                  fontSize: 13,
                  color: C.deep,
                  lineHeight: 1.6,
                  resize: "none",
                  outline: "none",
                  fontFamily: "inherit",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => { e.target.style.borderColor = C.lake; }}
                onBlur={(e) => { e.target.style.borderColor = C.mist; }}
              />
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={handleSend}
                disabled={!inputValue.trim() || isStreaming}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  border: "none",
                  background:
                    !inputValue.trim() || isStreaming ? C.pond : C.lake,
                  color: C.cloud,
                  fontSize: 18,
                  cursor:
                    !inputValue.trim() || isStreaming
                      ? "not-allowed"
                      : "pointer",
                  flexShrink: 0,
                  transition: "background 0.2s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ↑
              </motion.button>
            </div>
          )}

          {/* 턴 카운터 */}
          {phase === "chatting" && (
            <p
              style={{
                fontSize: 10,
                color: C.pond,
                textAlign: "center",
                marginTop: 8,
              }}
            >
              {turnCount}/{MAX_TURNS} 턴 · 세션이 끝나면 자동으로 마무리돼요
            </p>
          )}
        </>
      )}

      {/* ── 완료 카드 ── */}
      {phase === "complete" && (
        <SessionCompleteCard
          intensityBefore={context.intensity}
          intensityAfter={intensityAfter}
          onFinish={handleFinish}
        />
      )}
    </div>
  );
}
