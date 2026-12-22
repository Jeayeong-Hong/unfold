export const whiskies = [
  {
    slug: "lagavulin-16",
    name: "Lagavulin 16",
    region: "Islay",
    distillery: "Lagavulin",
    label: "ISLAY SINGLE MALT",
    age: 16,
    abv: 43,
    style: "Peated single malt",
    nose: "짙은 훈연 향, 바닷바람, 은은한 말린 과일.",
    palate: "피트 스모크와 달콤한 오크가 어우러지는 인상.",
    finish: "긴 여운 속에 남는 스모크와 짭짤함.",
  },
  {
    slug: "bunnahabhain-12",
    name: "Bunnahabhain 12",
    region: "Islay",
    distillery: "Bunnahabhain",
    label: "ISLAY SINGLE MALT",
    age: 12,
    abv: 46.3,
    style: "Single malt",
    nose: "건과일과 고소한 견과류, 가벼운 바다의 향.",
    palate: "부드러운 단맛과 셰리의 풍미.",
    finish: "은은한 오크와 달콤한 여운.",
  },
  {
    slug: "talisker-10",
    name: "Talisker 10",
    region: "Skye",
    distillery: "Talisker",
    label: "ISLAND SINGLE MALT",
    age: 10,
    abv: 45.8,
    style: "Peated single malt",
    nose: "바닷바람, 스모크, 가벼운 감귤류.",
    palate: "스모키함과 후추를 연상시키는 풍미.",
    finish: "짭짤하고 드라이한 여운.",
  },
] as const;

export type Whisky = Record<keyof (typeof whiskies)[number], string>;
export const ageAndStrength = (item: Whisky) =>
  [item.age && `${item.age} years`, item.abv && `${item.abv}%`]
    .filter(Boolean)
    .join(" · ") || "—";
