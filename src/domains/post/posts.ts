import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";
import { type ComponentType, cache } from "react";
import type { editorial } from "@/config/journal";
import { whiskies } from "@/domains/journal/whisky-data";
import { readSnapshot, storageEnabled } from "@/domains/writer/storage";
import {
  type Article,
  blankArticle,
  type Category,
  type Entry,
} from "./article";

type Post = {
  topic?: Article["topic"];
  category: Category;
  slug: string;
  title: string;
  label: string;
  summary: string;
  photo?: keyof typeof editorial;
  place?: string;
  load: () => Promise<{ default: ComponentType }>;
};

const originals: Post[] = [
  {
    category: "development",
    slug: "simplifying-complex-ui",
    topic: "프론트엔드",
    title: "복잡한 UI를 단순하게 만드는 구조",
    label: "NEXT.JS · ARCHITECTURE",
    summary: "컴포넌트의 책임과 상태를 명확히 분리하는 방법.",
    load: () => import("../../../content/posts/simplifying-complex-ui.mdx"),
  },
  {
    category: "development",
    slug: "optimistic-updates",
    topic: "트러블슈팅",
    title: "Optimistic Update와 롤백",
    label: "REACT · TROUBLESHOOTING",
    summary: "사용자 경험과 데이터 일관성 사이의 균형.",
    load: () => import("../../../content/posts/optimistic-updates.mdx"),
  },
  {
    category: "development",
    slug: "interactive-journal",
    topic: "프로젝트",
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

const seeds = originals.map(({ load, ...metadata }) => {
  const tasting = whiskies.find((w) => w.slug === metadata.slug);
  const live: Article = {
    ...blankArticle,
    ...metadata,
    photo: metadata.photo ?? "",
    ...(tasting && {
      distillery: tasting.distillery,
      style: tasting.style,
      palate: tasting.palate,
      finish: tasting.finish,
      age: String(tasting.age),
      abv: String(tasting.abv),
    }),
  };
  const entry: Entry = {
    id: metadata.slug,
    live,
    draft: null,
    revision: 0,
    deleted: false,
  };
  return { entry, load };
});

const seedById = new Map(seeds.map(({ entry }) => [entry.id, entry]));

// Only store changed articles. A tombstone masks its original MDX even after a deploy.
export const mergeEntries = (changes: Entry[]) => {
  // Older snapshots have no topic. Keep their original classification on edit.
  const byId = new Map(
    changes.map((entry) => {
      const topic = seedById.get(entry.id)?.live?.topic ?? blankArticle.topic;
      const normalize = (post: Article | null) =>
        post && { ...blankArticle, ...post, topic: post.topic ?? topic };
      return [
        entry.id,
        {
          ...entry,
          live: normalize(entry.live),
          draft: normalize(entry.draft),
        },
      ] as const;
    }),
  );
  return [
    ...Array.from(byId.values()).filter((entry) => !seedById.has(entry.id)),
    ...seeds.map(({ entry }) => byId.get(entry.id) ?? entry),
  ].filter((entry) => entry.live || entry.draft);
};

export const isOriginal = (id: string) => seedById.has(id);

export const withSource = async (entry: Entry): Promise<Entry> => {
  if (!entry.live || entry.live.body || !isOriginal(entry.id)) return entry;
  const file = entry.live.category === "whisky" ? "tasting-notes" : entry.id;
  const body = await readFile(
    join(process.cwd(), "content/posts", `${file}.mdx`),
    "utf8",
  );
  return { ...entry, live: { ...entry.live, body: body.trim() } };
};
export const writerEntries = async () => {
  const { entries } = await readSnapshot();
  return Promise.all(mergeEntries(entries).map(withSource));
};

export const publishedPosts = cache(async () => {
  if (storageEnabled) await connection();
  const { entries } = await readSnapshot();
  return mergeEntries(entries).flatMap(({ live, deleted, id }) => {
    if (!live || deleted) return [];
    const load = live.body
      ? undefined
      : seeds.find((seed) => seed.entry.id === id)?.load;
    return [{ ...live, load }];
  });
});

export const postsFor = async (category: Category) =>
  (await publishedPosts()).filter((post) => post.category === category);
export const findPost = async (category: string, slug: string) =>
  (await publishedPosts()).find(
    (post) => post.category === category && post.slug === slug,
  );
