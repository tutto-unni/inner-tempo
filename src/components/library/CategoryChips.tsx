"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { InsightCategory } from "@/types/insight";

const C = {
  mist: "#E0EBE7",
  pond: "#B5CFC5",
  moss: "#7BA396",
  lake: "#4A7A6B",
  deep: "#2D4A40",
};

interface CategoryChipsProps {
  categories: InsightCategory[];
  selected: InsightCategory | null;
}

export default function CategoryChips({ categories, selected }: CategoryChipsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleSelect(cat: InsightCategory | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (cat) {
      params.set("category", cat);
    } else {
      params.delete("category");
    }
    router.push(`/library?${params.toString()}`);
  }

  const allItems: Array<{ label: string; value: InsightCategory | null }> = [
    { label: "전체", value: null },
    ...categories.map((c) => ({ label: c, value: c })),
  ];

  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        paddingBottom: 4,
      }}
    >
      {allItems.map(({ label, value }) => {
        const isActive = value === selected;
        return (
          <button
            key={label}
            onClick={() => handleSelect(value)}
            style={{
              fontSize: 13,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? "#fff" : C.moss,
              background: isActive ? C.lake : "#fff",
              border: `1.5px solid ${isActive ? C.lake : C.mist}`,
              padding: "7px 16px",
              borderRadius: 100,
              cursor: "pointer",
              transition: "all 0.18s ease",
              lineHeight: 1,
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
