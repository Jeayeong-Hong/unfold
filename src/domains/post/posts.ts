import type { ComponentType } from "react";
import type { editorial } from "@/config/journal";
import { whiskies } from "@/domains/journal/whisky-data";

export type Category = "development" | "whisky" | "travel";

type Post = {
  category: Category;
  slug: string;
  title: string;
  label: string;
  summary: string;
  photo?: keyof typeof editorial;
  place?: string;
  load: () => Promise<{ default: ComponentType }>;
};

export const posts: Post[] = [
  {
    category: "development",
    slug: "simplifying-complex-ui",
    title: "복잡한 UI를 단순하게 만드는 구조",
    label: "NEXT.JS · ARCHITECTURE",
    summary: "컴포넌트의 책임과 상태를 명확히 분리하는 방법.",
    load: () => import("../../../content/posts/simplifying-complex-ui.mdx"),
  },
  {
    category: "development",
    slug: "optimistic-updates",
    title: "Optimistic Update와 롤백",
    label: "REACT · TROUBLESHOOTING",
    summary: "사용자 경험과 데이터 일관성 사이의 균형.",
    load: () => import("../../../content/posts/optimistic-updates.mdx"),
  },
  {
    category: "development",
    slug: "interactive-journal",
    title: "인터랙티브 블로그를 만드는 이유",
    label: "PROJECT · JOURNAL",
    summary: "기록의 방식 자체를 디자인하는 실험.",
    load: () => import("../../../content/posts/interactive-journal.mdx"),
  },
  {
    category: "travel",
    slug: "a-quiet-morning-in-kyoto",
    title: "A quiet morning in Kyoto",
    label: "JAPAN · TRAVEL JOURNAL",
    summary:
      "낯선 도시의 골목을 걸으며, 여행에서 마주한 조용한 순간들을 기록합니다.",
    photo: "kyoto",
    place: "Kyoto, Japan",
    load: () => import("../../../content/posts/a-quiet-morning-in-kyoto.mdx"),
  },
  {
    category: "travel",
    slug: "in-transit",
    title: "떠나는 순간부터 여행은 시작된다",
    label: "TRAVEL ESSAY",
    summary: "창밖의 구름과 여행의 시작.",
    photo: "flight",
    place: "In transit",
    load: () => import("../../../content/posts/in-transit.mdx"),
  },
  {
    category: "travel",
    slug: "walking-kyoto",
    title: "교토의 골목을 걷다",
    label: "JAPAN",
    summary: "낯선 장소에서 발견한 풍경과 기억.",
    photo: "kyoto",
    place: "Kyoto, Japan",
    load: () => import("../../../content/posts/walking-kyoto.mdx"),
  },
  ...whiskies.map(
    (whisky): Post => ({
      category: "whisky",
      slug: whisky.slug,
      title: whisky.name,
      label: whisky.label,
      summary: whisky.nose,
      photo: "whisky",
      place: whisky.region,
      load: () => import("../../../content/posts/tasting-notes.mdx"),
    }),
  ),
];

export const postsFor = (category: Category) =>
  posts.filter((post) => post.category === category);
export const findPost = (category: string, slug: string) =>
  posts.find((post) => post.category === category && post.slug === slug);
