import OpenAI from "openai";
import { createServerSupabaseClient } from "./supabase-server";
import { COLORS } from "@/components/dashboard/mock-data";
import type {
  MoodFlowPoint,
  MoodFrequencyItem,
  ConditionOverlayPoint,
} from "@/components/dashboard/mock-data";

// ============================================
// 상수
// ============================================

type PrimaryMood =
  | "anxious" | "low" | "irritated" | "exhausted" | "complex"
  | "flat" | "normal" | "okay" | "peaceful" | "satisfied" | "happy";

const MOOD_KO: Partial<Record<PrimaryMood, string>> = {
  anxious:   "불안",
  low:       "무기력",
  irritated: "예민",
  exhausted: "지침",
  complex:   "복잡",
  flat:      "담담",
  normal:    "보통",
  okay:      "괜찮음",
  peaceful:  "편안",
  satisfied: "만족",
  happy:     "설렘",
};

const MOOD_COLOR: Partial<Record<PrimaryMood, { color: string; textColor: string }>> = {
  anxious:   { color: COLORS.anxious,   textColor: COLORS.anxiousText },
  low:       { color: COLORS.low,       textColor: COLORS.lowText },
  irritated: { color: COLORS.sensitive, textColor: COLORS.sensitiveText },
  exhausted: { color: COLORS.burnout,   textColor: COLORS.burnoutText },
  complex:   { color: COLORS.sensitive, textColor: COLORS.sensitiveText },
  flat:      { color: COLORS.low,       textColor: COLORS.lowText },
  normal:    { color: COLORS.okay,      textColor: COLORS.okayText },
  okay:      { color: COLORS.okay,      textColor: COLORS.okayText },
  peaceful:  { color: COLORS.happy,     textColor: COLORS.happyText },
  satisfied: { color: COLORS.happy,     textColor: COLORS.happyText },
  happy:     { color: COLORS.happy,     textColor: COLORS.happyText },
};

/** 히트맵 표시용 감정 키 (4가지로 통합) */
type HeatmapMoodKey = "anxious" | "sensitive" | "burnout" | "okay";

function toHeatmapKey(mood: PrimaryMood): HeatmapMoodKey {
  if (mood === "anxious") return "anxious";
  if (mood === "irritated" || mood === "complex") return "sensitive";
  if (mood === "low" || mood === "exhausted") return "burnout";
  return "okay";
}

const DAY_LABELS_KST = ["일", "월", "화", "수", "목", "금", "토"];
const HEATMAP_DAYS   = ["월", "화", "수", "목", "금", "토", "일"];
const HEATMAP_HOURS  = ["06", "09", "12", "15", "18", "21"] as const;

// ============================================
// 시간 헬퍼 (KST = UTC+9)
// ============================================

function getKSTDate(isoUtc: string): Date {
  return new Date(new Date(isoUtc).getTime() + 9 * 60 * 60 * 1000);
}

function getDayLabelKST(isoUtc: string): string {
  return DAY_LABELS_KST[getKSTDate(isoUtc).getUTCDay()];
}

/** 시간 슬롯 반환 — 새벽(00-05)은 null(제외) */
function getHourSlotKST(isoUtc: string): (typeof HEATMAP_HOURS)[number] | null {
  const h = getKSTDate(isoUtc).getUTCHours();
  if (h >= 6  && h < 9)  return "06";
  if (h >= 9  && h < 12) return "09";
  if (h >= 12 && h < 15) return "12";
  if (h >= 15 && h < 18) return "15";
  if (h >= 18 && h < 21) return "18";
  if (h >= 21)            return "21";
  return null;
}

function toMMDD(iso: string): string {
  const d = new Date(iso);
  const m   = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${m}-${day}`;
}

function toDayLabel(iso: string): string {
  return DAY_LABELS_KST[new Date(iso).getDay()];
}

function getLastNDays(n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

// ============================================
// 공개 타입
// ============================================

export interface HeatmapCell {
  day:   string;   // "월"|"화"|...|"일"
  hour:  string;   // "06"|"09"|"12"|"15"|"18"|"21"
  mood:  HeatmapMoodKey;
  value: number;   // 0-10
}

export interface DashboardSnapshots {
  recordedDays:      number;
  completedSessions: number;
  okayRatio:         number;
  avgSleep:          string;
}

export interface DashboardData {
  flowData:      MoodFlowPoint[];
  frequencyData: MoodFrequencyItem[];
  conditionData: ConditionOverlayPoint[];
  heatmapData:   HeatmapCell[];
  snapshots:     DashboardSnapshots;
  dateRange:     string;
}

// ============================================
// 메인 fetch 함수
// ============================================

export async function fetchDashboardData(): Promise<DashboardData | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return null;

    const last7 = getLastNDays(7);
    const since = new Date(last7[0] + "T00:00:00.000Z").toISOString();

    const [
      { data: moodEntries },
      { data: condEntries },
      { count: sessionCount },
    ] = await Promise.all([
      supabase
        .from("mood_entries")
        .select("id, recorded_at, primary_moods, intensity")
        .eq("user_id", user.id)
        .gte("recorded_at", since)
        .order("recorded_at", { ascending: true }),

      supabase
        .from("condition_entries")
        .select("recorded_at, sleep_hours, caffeine, mood_entry_id")
        .eq("user_id", user.id)
        .gte("recorded_at", since),

      supabase
        .from("session_entries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_completed", true)
        .gte("started_at", since),
    ]);

    if (!moodEntries || moodEntries.length === 0) return null;

    // ── 날짜별 grouping ──
    type DayBucket = {
      anxious: number; low: number; okay: number; sensitive: number;
      totalIntensity: number; count: number;
    };
    const flowMap = new Map<string, DayBucket>();
    last7.forEach((day) =>
      flowMap.set(day, { anxious: 0, low: 0, okay: 0, sensitive: 0, totalIntensity: 0, count: 0 })
    );

    const moodCounts: Partial<Record<PrimaryMood, number>> = {};

    moodEntries.forEach((entry) => {
      const day = entry.recorded_at.split("T")[0];
      const bucket = flowMap.get(day);
      if (!bucket) return;

      bucket.totalIntensity += entry.intensity;
      bucket.count++;

      (entry.primary_moods as PrimaryMood[]).forEach((mood) => {
        moodCounts[mood] = (moodCounts[mood] ?? 0) + 1;

        if (mood === "anxious")
          bucket.anxious = Math.max(bucket.anxious, entry.intensity);
        else if (mood === "low" || mood === "exhausted" || mood === "flat" || mood === "normal")
          bucket.low = Math.max(bucket.low, entry.intensity);
        else if (mood === "irritated" || mood === "complex")
          bucket.sensitive = Math.max(bucket.sensitive, entry.intensity);
        else
          bucket.okay = Math.max(bucket.okay, entry.intensity);
      });

      flowMap.set(day, bucket);
    });

    // ── flowData ──
    const flowData: MoodFlowPoint[] = last7.map((day) => {
      const b = flowMap.get(day)!;
      return {
        date:      toMMDD(day),
        label:     toDayLabel(day),
        anxious:   b.anxious,
        low:       b.low,
        okay:      b.okay,
        sensitive: b.sensitive,
      };
    });

    // ── frequencyData ──
    const frequencyData: MoodFrequencyItem[] = (
      Object.entries(moodCounts) as [PrimaryMood, number][]
    )
      .filter(([, v]) => v > 0)
      .sort(([, a], [, b]) => b - a)
      .map(([mood, value]) => ({
        name: MOOD_KO[mood] ?? mood,
        value,
        ...(MOOD_COLOR[mood] ?? { color: COLORS.okay, textColor: COLORS.okayText }),
      }));

    // ── conditionData ──
    const condMap = new Map<string, { sleep: number; caffeine: number }>();
    condEntries?.forEach((c) => {
      const day = c.recorded_at.split("T")[0];
      condMap.set(day, {
        sleep:    Number(c.sleep_hours ?? 0),
        caffeine: c.caffeine ?? 0,
      });
    });

    const conditionData: ConditionOverlayPoint[] = last7.map((day) => {
      const cond      = condMap.get(day);
      const dayMoods  = moodEntries.filter((m) => m.recorded_at.startsWith(day));
      const avgIntensity =
        dayMoods.length > 0
          ? Math.round(dayMoods.reduce((s, m) => s + m.intensity, 0) / dayMoods.length)
          : 0;
      return {
        date:          toMMDD(day),
        label:         toDayLabel(day),
        sleepHours:    cond?.sleep ?? 0,
        moodIntensity: avgIntensity,
        caffeine:      cond?.caffeine ?? 0,
      };
    });

    // ── heatmapData (요일 × 시간대 × 감정) ──
    type CellAccum = Map<HeatmapMoodKey, { total: number; count: number }>;
    const heatAccum = new Map<string, CellAccum>();

    moodEntries.forEach((entry) => {
      const dayLabel = getDayLabelKST(entry.recorded_at);
      const hourSlot = getHourSlotKST(entry.recorded_at);
      if (!hourSlot) return;

      const cellKey = `${dayLabel}-${hourSlot}`;
      if (!heatAccum.has(cellKey)) heatAccum.set(cellKey, new Map());
      const cellMap = heatAccum.get(cellKey)!;

      (entry.primary_moods as PrimaryMood[]).forEach((mood) => {
        const key = toHeatmapKey(mood);
        const prev = cellMap.get(key) ?? { total: 0, count: 0 };
        cellMap.set(key, { total: prev.total + entry.intensity, count: prev.count + 1 });
      });
    });

    const heatmapData: HeatmapCell[] = [];
    HEATMAP_DAYS.forEach((day) => {
      HEATMAP_HOURS.forEach((hourSlot) => {
        const cellMap = heatAccum.get(`${day}-${hourSlot}`);
        if (!cellMap || cellMap.size === 0) {
          heatmapData.push({ day, hour: hourSlot, mood: "okay", value: 0 });
          return;
        }
        let dominantMood: HeatmapMoodKey = "okay";
        let maxAvg = 0;
        for (const [k, { total, count }] of cellMap) {
          const avg = total / count;
          if (avg > maxAvg) { maxAvg = avg; dominantMood = k; }
        }
        heatmapData.push({ day, hour: hourSlot, mood: dominantMood, value: Math.round(maxAvg) });
      });
    });

    // ── 스냅샷 ──
    const uniqueDays    = new Set(moodEntries.map((m) => m.recorded_at.split("T")[0])).size;
    const totalEntries  = moodEntries.length;
    const okayCount     = moodEntries.filter((m) =>
      (m.primary_moods as PrimaryMood[]).some(
        (mood) => ["okay", "peaceful", "satisfied", "happy"].includes(mood)
      )
    ).length;
    const okayRatio = Math.round((okayCount / totalEntries) * 100);

    const sleepVals = (condEntries ?? [])
      .map((c) => Number(c.sleep_hours))
      .filter((v) => v > 0);
    const avgSleep =
      sleepVals.length > 0
        ? (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1) + "h"
        : "-";

    const dateRange = `${toMMDD(last7[0])} – ${toMMDD(last7[6])}`;

    return {
      flowData,
      frequencyData,
      conditionData,
      heatmapData,
      snapshots: {
        recordedDays:      uniqueDays,
        completedSessions: sessionCount ?? 0,
        okayRatio,
        avgSleep,
      },
      dateRange,
    };
  } catch {
    return null;
  }
}

// ============================================
// AI 주간 인사이트 생성
// ============================================

let _openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!_openaiClient) _openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _openaiClient;
}

/**
 * DashboardData를 기반으로 AI 주간 인사이트 2-3문장을 생성한다.
 * API 키 없거나 오류 시 빈 배열 반환 (그레이스풀 폴백).
 */
export async function generateWeeklyInsight(data: DashboardData): Promise<string[]> {
  const client = getOpenAI();
  if (!client) return [];

  try {
    const topMoods = data.frequencyData
      .slice(0, 4)
      .map((f) => `${f.name} ${f.value}회`)
      .join(", ");

    // 수면과 감정 강도 상관 패턴 텍스트화
    const condLines = data.conditionData
      .filter((c) => c.moodIntensity > 0)
      .map((c) => `${c.label}: 수면 ${c.sleepHours}h, 강도 ${c.moodIntensity}/10, 카페인 ${c.caffeine}잔`)
      .join(" / ");

    const prompt = [
      `다음은 이번 주(${data.dateRange}) 감정·컨디션 기록 요약입니다.`,
      `- 기록한 날: ${data.snapshots.recordedDays}일`,
      `- 완료 세션: ${data.snapshots.completedSessions}회`,
      `- 자주 느낀 감정: ${topMoods || "없음"}`,
      `- 평균 수면: ${data.snapshots.avgSleep}`,
      `- 긍정 감정 비율: ${data.snapshots.okayRatio}%`,
      condLines ? `- 일별 상태: ${condLines}` : "",
      ``,
      `이 데이터를 바탕으로 2-3개의 짧은 인사이트 문장을 한국어로 생성해주세요.`,
      `각 줄은 하나의 관찰이나 패턴을 담담하게 전달하세요.`,
      `판단·충고·낙관 없이, 사실을 부드럽게 연결하는 톤으로 작성하세요.`,
      `각 줄을 새 줄(\\n)로 구분하세요.`,
    ]
      .filter(Boolean)
      .join("\n");

    const response = await client.chat.completions.create({
      model:      "gpt-4o-mini",
      max_tokens: 256,
      messages: [
        {
          role:    "system",
          content:
            "당신은 Inner Tempo의 주간 인사이트 생성기입니다. 사용자의 감정·컨디션 데이터를 바탕으로 짧고 담담한 관찰 문장을 생성합니다. 한국어로만 답하세요.",
        },
        { role: "user", content: prompt },
      ],
    });

    const text = response.choices[0]?.message?.content ?? "";
    return text
      .split("\n")
      .map((l) => l.trim().replace(/^[-•·\d.]\s*/, ""))
      .filter(Boolean)
      .slice(0, 3);
  } catch (err) {
    console.error("[generateWeeklyInsight] 실패:", err instanceof Error ? err.message : err);
    return [];
  }
}
