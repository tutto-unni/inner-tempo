"use client";

import { useRouter } from "next/navigation";
import MoodEntryForm from "./MoodEntryForm";
import type { Axis } from "@/types/session";
import type { PrimaryMood } from "@/types/mood";

/**
 * Server Component인 app/page.tsx에서 사용하기 위한 클라이언트 래퍼.
 * 축이 결정되면 moods·intensity·journal·moodEntryId를 URL 파라미터로 포함해 세션 페이지로 라우팅한다.
 */
export default function MoodEntryFormWrapper() {
  const router = useRouter();

  function handleAxisSelected(
    axis: Axis,
    moodEntryId: string,
    moods: PrimaryMood[],
    intensity: number,
    journal: string
  ) {
    const params = new URLSearchParams({
      mood_entry_id: moodEntryId,
      moods: moods.join(","),
      intensity: String(intensity),
    });
    if (journal.trim()) params.set("journal", journal.trim());
    router.push(`/session/${axis}?${params.toString()}`);
  }

  return <MoodEntryForm onAxisSelected={handleAxisSelected} />;
}
