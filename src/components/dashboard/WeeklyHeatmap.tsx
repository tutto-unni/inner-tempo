import { COLORS } from "./mock-data";
import type { HeatmapCell } from "@/lib/dashboard";

const DAYS  = ["월", "화", "수", "목", "금", "토", "일"];
const HOURS = ["06시", "09시", "12시", "15시", "18시", "21시"];

const MOOD_COLORS: Record<string, string> = {
  okay:      COLORS.okay,
  sensitive: COLORS.sensitive,
  anxious:   COLORS.anxious,
  burnout:   COLORS.burnout,
};

const MOOD_LABELS: Record<string, string> = {
  okay:      "괜찮음",
  sensitive: "예민",
  anxious:   "불안",
  burnout:   "지침",
};

function toOpacity(value: number): number {
  if (value === 0) return 0.06;
  return 0.15 + (value / 10) * 0.75;
}

interface WeeklyHeatmapProps {
  data: HeatmapCell[];
}

export default function WeeklyHeatmap({ data }: WeeklyHeatmapProps) {
  const hasData = data.some((c) => c.value > 0);

  return (
    <div>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: COLORS.deep, marginBottom: 4 }}>
        요일 × 시간대 감정 분포
      </h3>
      <p style={{ fontSize: 11, color: COLORS.pond, marginBottom: 16 }}>
        {hasData
          ? "색이 진할수록 해당 시간대의 감정 강도가 높아요"
          : "기록이 쌓이면 시간대별 패턴이 여기에 나타나요"}
      </p>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            borderCollapse: "separate",
            borderSpacing: 4,
            width: "100%",
            minWidth: 320,
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  width: 36,
                  fontSize: 10,
                  color: COLORS.pond,
                  fontWeight: 400,
                  textAlign: "right",
                  paddingRight: 6,
                }}
              />
              {DAYS.map((d) => (
                <th
                  key={d}
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: COLORS.moss,
                    textAlign: "center",
                    paddingBottom: 4,
                  }}
                >
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour) => {
              const hourKey = hour.replace("시", "");
              return (
                <tr key={hour}>
                  <td
                    style={{
                      fontSize: 10,
                      color: COLORS.pond,
                      textAlign: "right",
                      paddingRight: 6,
                      whiteSpace: "nowrap",
                      verticalAlign: "middle",
                    }}
                  >
                    {hour}
                  </td>
                  {DAYS.map((day) => {
                    const cell  = data.find((c) => c.hour === hourKey && c.day === day);
                    const mood  = cell?.mood ?? "okay";
                    const value = cell?.value ?? 0;
                    const bg    = MOOD_COLORS[mood] ?? COLORS.mist;
                    const opacity = toOpacity(value);

                    return (
                      <td
                        key={day}
                        title={
                          value > 0
                            ? `${day} ${hour} · ${MOOD_LABELS[mood] ?? mood} ${value}/10`
                            : `${day} ${hour} · 기록 없음`
                        }
                        style={{
                          width:           32,
                          height:          28,
                          borderRadius:    6,
                          backgroundColor: bg,
                          opacity,
                          cursor:          "default",
                          transition:      "opacity 0.15s",
                        }}
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 범례 */}
      <div style={{ display: "flex", gap: 14, marginTop: 14, flexWrap: "wrap" }}>
        {Object.entries(MOOD_LABELS).map(([key, label]) => (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span
              style={{
                display:      "inline-block",
                width:        10,
                height:       10,
                borderRadius: 3,
                background:   MOOD_COLORS[key],
                opacity:      0.7,
              }}
            />
            <span style={{ fontSize: 10, color: COLORS.moss }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
