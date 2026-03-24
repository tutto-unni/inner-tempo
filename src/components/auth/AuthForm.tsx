"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  signInWithEmail,
  signUpWithEmail,
  linkEmailToAnonymous,
} from "@/app/actions/auth";
import type { AuthResult } from "@/app/actions/auth";

const C = {
  cloud: "#F5F7F6",
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
  error: "#C0392B",
};

type Mode = "login" | "signup" | "link";

interface Props {
  /** true면 현재 사용자가 익명 — "계정 연결" 탭 표시 */
  isAnonymous: boolean;
}

export default function AuthForm({ isAnonymous }: Props) {
  const [mode, setMode] = useState<Mode>(isAnonymous ? "link" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [result, setResult] = useState<AuthResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const TABS: { id: Mode; label: string }[] = [
    ...(isAnonymous ? [{ id: "link" as Mode, label: "계정 연결" }] : []),
    { id: "login", label: "로그인" },
    { id: "signup", label: "회원가입" },
  ];

  function resetForm() {
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setResult(null);
  }

  function handleTabChange(m: Mode) {
    setMode(m);
    resetForm();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);

    if ((mode === "signup" || mode === "link") && password !== confirmPassword) {
      setResult({ ok: false, error: "비밀번호가 일치하지 않아요." });
      return;
    }
    if (password.length < 6) {
      setResult({ ok: false, error: "비밀번호는 6자 이상이어야 해요." });
      return;
    }

    startTransition(async () => {
      let res: AuthResult;
      if (mode === "login") res = await signInWithEmail(email, password);
      else if (mode === "signup") res = await signUpWithEmail(email, password);
      else res = await linkEmailToAnonymous(email, password);
      setResult(res);
    });
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    height: 48,
    borderRadius: 12,
    border: `1.5px solid ${C.mist}`,
    background: "#fff",
    padding: "0 16px",
    fontSize: 14,
    color: C.deep,
    outline: "none",
    transition: "border-color 0.2s",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    color: C.moss,
    marginBottom: 6,
    display: "block",
  };

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 24,
        border: `1px solid ${C.mist}`,
        padding: 32,
        boxShadow: "0 4px 32px rgba(45,74,64,0.08)",
        maxWidth: 400,
        width: "100%",
      }}
    >
      {/* 상단 */}
      <div style={{ marginBottom: 28 }}>
        <p
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: C.moss,
            textTransform: "uppercase",
            letterSpacing: "0.12em",
            marginBottom: 6,
          }}
        >
          Inner Tempo
        </p>
        <h2
          style={{
            fontFamily: "var(--font-display, serif)",
            fontSize: 20,
            fontWeight: 700,
            color: C.deep,
            marginBottom: 6,
          }}
        >
          {mode === "link"
            ? "기존 기록을 유지하며 계정 만들기"
            : mode === "login"
            ? "다시 만나서 반가워요"
            : "함께 시작해요"}
        </h2>
        <p style={{ fontSize: 13, color: C.moss, lineHeight: 1.6 }}>
          {mode === "link"
            ? "이메일을 연결하면 어떤 기기에서든 기록에 접근할 수 있어요."
            : mode === "login"
            ? "이메일과 비밀번호로 로그인하세요."
            : "이메일과 비밀번호로 새 계정을 만드세요."}
        </p>
      </div>

      {/* 탭 */}
      <div
        style={{
          display: "flex",
          gap: 4,
          background: C.mist,
          borderRadius: 12,
          padding: 4,
          marginBottom: 24,
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id)}
            style={{
              flex: 1,
              height: 36,
              borderRadius: 9,
              border: "none",
              background: mode === tab.id ? "#fff" : "transparent",
              color: mode === tab.id ? C.lake : C.moss,
              fontSize: 13,
              fontWeight: mode === tab.id ? 600 : 400,
              cursor: "pointer",
              transition: "all 0.2s",
              boxShadow:
                mode === tab.id ? "0 1px 6px rgba(45,74,64,0.10)" : "none",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 폼 */}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <label htmlFor="auth-email" style={labelStyle}>이메일</label>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            placeholder="hello@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isPending}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="auth-password" style={labelStyle}>비밀번호</label>
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            placeholder="6자 이상"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isPending}
            style={inputStyle}
          />
        </div>

        <AnimatePresence>
          {(mode === "signup" || mode === "link") && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              style={{ overflow: "hidden" }}
            >
              <label htmlFor="auth-confirm" style={labelStyle}>비밀번호 확인</label>
              <input
                id="auth-confirm"
                name="confirm"
                type="password"
                required
                placeholder="비밀번호를 한 번 더 입력해 주세요"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isPending}
                style={inputStyle}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 결과 메시지 */}
        <AnimatePresence>
          {result && (
            <motion.p
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{
                fontSize: 13,
                color: result.ok ? C.lake : C.error,
                background: result.ok
                  ? "rgba(74,122,107,0.08)"
                  : "rgba(192,57,43,0.06)",
                borderRadius: 10,
                padding: "10px 14px",
                lineHeight: 1.5,
              }}
            >
              {result.ok ? "✓ " : "⚠ "}
              {result.ok ? result.message : result.error}
            </motion.p>
          )}
        </AnimatePresence>

        <motion.button
          type="submit"
          disabled={isPending}
          whileTap={{ scale: 0.97 }}
          style={{
            height: 48,
            borderRadius: 12,
            border: "none",
            background: isPending ? C.pond : C.lake,
            color: C.cloud,
            fontSize: 14,
            fontWeight: 600,
            cursor: isPending ? "not-allowed" : "pointer",
            transition: "background 0.2s",
            marginTop: 4,
          }}
        >
          {isPending
            ? "처리 중…"
            : mode === "login"
            ? "로그인"
            : mode === "signup"
            ? "회원가입"
            : "계정 연결하기"}
        </motion.button>
      </form>

      {/* 하단 안내 */}
      {mode === "link" && (
        <p
          style={{
            fontSize: 11,
            color: C.pond,
            textAlign: "center",
            marginTop: 16,
            lineHeight: 1.6,
          }}
        >
          기존 감정 기록이 그대로 유지됩니다.
          <br />
          연결 후 이메일 인증이 필요할 수 있어요.
        </p>
      )}
    </div>
  );
}
