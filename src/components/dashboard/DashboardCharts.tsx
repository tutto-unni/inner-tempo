"use client";

import dynamic from "next/dynamic";
import { COLORS } from "./mock-data";
import type { MoodFlowPoint, MoodFrequencyItem, ConditionOverlayPoint } from "./mock-data";

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      style={{ height, background: COLORS.mist, borderRadius: 12, opacity: 0.5 }}
      aria-label="차트 불러오는 중"
    />
  );
}

const MoodFlowChart = dynamic(() => import("./MoodFlowChart"), {
  ssr: false,
  loading: () => <ChartSkeleton height={180} />,
});

const MoodFrequency = dynamic(() => import("./MoodFrequency"), {
  ssr: false,
  loading: () => <ChartSkeleton height={160} />,
});

const ConditionOverlay = dynamic(() => import("./ConditionOverlay"), {
  ssr: false,
  loading: () => <ChartSkeleton height={180} />,
});

export type { MoodFlowPoint, MoodFrequencyItem, ConditionOverlayPoint };
export { MoodFlowChart, MoodFrequency, ConditionOverlay };
