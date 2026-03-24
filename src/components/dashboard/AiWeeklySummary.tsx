import { COLORS } from "./mock-data";

interface AiWeeklySummaryProps {
  insights: string[];
}

export default function AiWeeklySummary({ insights }: AiWeeklySummaryProps) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <span style={{ fontSize: 16 }}>✦</span>
        <div>
          <p
            style={{
              fontSize:        10,
              fontWeight:      600,
              color:           COLORS.lake,
              textTransform:   "uppercase",
              letterSpacing:   "0.12em",
              lineHeight:      1,
              marginBottom:    2,
            }}
          >
            AI 주간 인사이트
          </p>
          <p style={{ fontSize: 11, color: COLORS.moss }}>
            이번 주 패턴에서 발견한 것들이에요
          </p>
        </div>
      </div>

      {insights.length === 0 ? (
        <div
          style={{
            background:   COLORS.cloud,
            borderRadius: 12,
            padding:      "14px 16px",
            borderLeft:   `3px solid ${COLORS.pond}`,
          }}
        >
          <p style={{ fontSize: 13, color: COLORS.moss, lineHeight: 1.65 }}>
            기록이 더 쌓이면 여기에 나만의 패턴이 나타나요.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {insights.map((text, i) => (
            <div
              key={i}
              style={{
                background:   COLORS.cloud,
                borderRadius: 12,
                padding:      "14px 16px",
                borderLeft:   `3px solid ${COLORS.lake}`,
              }}
            >
              <p style={{ fontSize: 13, color: COLORS.deep, lineHeight: 1.65 }}>
                {text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
