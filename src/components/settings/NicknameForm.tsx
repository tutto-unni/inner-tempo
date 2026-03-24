"use client";

import { useState, useTransition } from "react";
import { updateNickname } from "@/app/actions/auth";

const C = {
  mist:  "#E0EBE7",
  moss:  "#7BA396",
  lake:  "#4A7A6B",
  deep:  "#2D4A40",
  cloud: "#F5F7F6",
  error: "#C0392B",
};

interface NicknameFormProps {
  currentNickname: string | null;
}

export default function NicknameForm({ currentNickname }: NicknameFormProps) {
  const [value, setValue]       = useState(currentNickname ?? "");
  const [message, setMessage]   = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await updateNickname(value);
      setMessage({ ok: result.ok, text: result.ok ? (result.message ?? "저장됐어요.") : result.error });
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          display:    "flex",
          alignItems: "center",
          gap:        10,
          padding:    "18px 0",
        }}
      >
        <span style={{ fontSize: 22, flexShrink: 0 }}>✏️</span>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: C.deep, marginBottom: 6 }}>
            닉네임
          </p>
          <input
            id="nickname"
            name="nickname"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="나만의 이름을 입력하세요"
            maxLength={20}
            style={{
              width:        "100%",
              height:       40,
              paddingInline: 12,
              borderRadius: 10,
              border:       `1.5px solid ${C.mist}`,
              background:   C.cloud,
              fontSize:     14,
              color:        C.deep,
              outline:      "none",
              boxSizing:    "border-box",
            }}
          />
          {message && (
            <p
              style={{
                marginTop: 6,
                fontSize:  12,
                color:     message.ok ? C.lake : C.error,
                lineHeight: 1.4,
              }}
            >
              {message.text}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          style={{
            height:        40,
            paddingInline: 16,
            borderRadius:  10,
            border:        "none",
            background:    C.lake,
            color:         "#fff",
            fontSize:      13,
            fontWeight:    600,
            cursor:        isPending ? "not-allowed" : "pointer",
            flexShrink:    0,
            opacity:       isPending ? 0.6 : 1,
          }}
        >
          {isPending ? "저장 중" : "저장"}
        </button>
      </div>
    </form>
  );
}
