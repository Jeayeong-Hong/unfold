import { editorial } from "@/config/journal";

export const categories = {
  development: "Development",
  whisky: "Whisky",
  travel: "Travel",
} as const;
export type Category = keyof typeof categories;

export const topics = [
  "AI",
  "프론트엔드",
  "백엔드",
  "인프라",
  "트러블슈팅",
  "프로젝트",
  "개발 일반",
] as const;
export type Topic = (typeof topics)[number];

export const blankArticle = {
  topic: "개발 일반" as Topic,
  title: "",
  slug: "",
  label: "",
  summary: "",
  body: "",
  place: "",
  distillery: "",
  style: "",
  palate: "",
  finish: "",
  age: "",
  abv: "",
  category: "development" as Category,
  photo: "" as "" | keyof typeof editorial,
};
export type Article = typeof blankArticle;
export type Entry = {
  id: string;
  live: Article | null;
  draft: Article | null;
  deleted: boolean;
  revision: number;
};
export type TrashChange = "trash" | "purge" | "restore";
export type Change =
  | "draft"
  | "publish"
  | TrashChange
  | "unpublish"
  | "discard";
export const moveEntry = (entry: Entry, change: TrashChange): Entry => ({
  ...entry,
  revision: entry.revision + 1,
  deleted: change !== "restore",
  ...(change === "purge" && { live: null, draft: null }),
});

export const currentArticle = (entry: Entry) =>
  entry.draft ?? entry.live ?? blankArticle;

export const validateArticle = (input: Article, publish: boolean) => {
  const article = { ...blankArticle };
  for (const key of Object.keys(article) as (keyof Article)[]) {
    const value = input?.[key];
    if (
      typeof value !== "string" ||
      value.length > (key === "body" ? 100000 : key === "summary" ? 400 : 120)
    )
      throw new Error(
        "제목과 항목은 120자, 요약은 400자, 본문은 10만 자까지 입력하세요.",
      );
    Object.assign(article, { [key]: publish ? value.trim() : value });
  }
  if (
    !Object.hasOwn(categories, article.category) ||
    (article.photo && !Object.hasOwn(editorial, article.photo))
  )
    throw new Error("카테고리와 사진을 확인해 주세요.");
  if (!topics.includes(article.topic))
    throw new Error("개발 주제를 확인해 주세요.");
  if (article.category !== "development") article.topic = blankArticle.topic;
  if (!publish) return article;
  if (!article.title || !article.body)
    throw new Error("제목과 본문을 입력해 주세요.");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(article.slug))
    throw new Error(
      "주소에는 영문 소문자와 숫자, 단어 사이의 하이픈만 사용할 수 있습니다.",
    );
  article.label ||= categories[article.category].toUpperCase();
  article.summary ||= article.body.replace(/\s+/g, " ").slice(0, 100);
  if (article.category === "whisky") {
    article.photo = "whisky";
    if (
      article.abv &&
      (!Number.isFinite(Number(article.abv)) ||
        Number(article.abv) < 0 ||
        Number(article.abv) > 100)
    )
      throw new Error("도수는 0부터 100까지 입력하세요.");
    if (article.age && !/^\d{1,3}$/.test(article.age))
      throw new Error("숙성 연수는 숫자로 입력하세요.");
  } else {
    article.distillery =
      article.style =
      article.palate =
      article.finish =
      article.age =
      article.abv =
        "";
  }
  return article;
};
