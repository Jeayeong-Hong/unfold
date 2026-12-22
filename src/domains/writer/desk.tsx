"use client";

import Link from "next/link";
import { useState } from "react";
import { categories, currentArticle, type Entry } from "@/domains/post/article";
import { logout } from "./actions";
import { Editor } from "./editor";

const groups = ["전체", "초안", "발행됨", "휴지통"] as const;
const status = (item: Entry) =>
  item.deleted
    ? "휴지통"
    : item.live
      ? item.draft
        ? "수정 중"
        : "발행됨"
      : "초안";
const inGroup = (item: Entry, group: string) => {
  if (item.deleted) return group === "휴지통";
  return (
    group === "전체" ||
    (group === "발행됨" && item.live) ||
    (group === "초안" && item.draft)
  );
};

export const Writer = ({ initial }: { initial: Entry[] }) => {
  const [entries, setEntries] = useState(initial);
  const [opened, setOpened] = useState<Entry | null>(null);
  const [group, setGroup] = useState<(typeof groups)[number]>("전체");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const matching = entries.filter((entry) => {
    const article = currentArticle(entry);
    return (
      inGroup(entry, group) &&
      [article.title, article.label, categories[article.category]]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  const open = (entry: Entry) => {
    setNotice("");
    setOpened(entry);
    window.scrollTo(0, 0);
  };
  if (opened)
    return (
      <Editor
        key={opened.id}
        entry={opened}
        onSave={(saved) => {
          setEntries((previous) => [
            ...(saved.live || saved.draft ? [saved] : []),
            ...previous.filter((item) => item.id !== saved.id),
          ]);
          setOpened(saved);
        }}
        onClose={(message) => {
          setOpened(null);
          setNotice(message);
          if (message) {
            setGroup("전체");
            setQuery("");
          }
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-10 sm:py-16">
      <div className="flex items-center justify-between font-mono text-xs tracking-widest text-muted">
        <span>UNFOLD / WRITER</span>
        <form action={logout}>
          <button type="submit" className="py-2 hover:underline">
            로그아웃
          </button>
        </form>
      </div>
      <div className="mt-3 mb-9 flex flex-wrap items-end justify-between gap-5">
        <h1 className="font-serif text-[clamp(44px,7vw,82px)] leading-none tracking-[-.055em]">
          Writing desk.
        </h1>
        <button
          type="button"
          className="bg-ink px-6 py-3.5 text-sm font-semibold text-paper hover:bg-neutral-700"
          onClick={() =>
            open({
              id: crypto.randomUUID(),
              live: null,
              draft: null,
              revision: 0,
              deleted: false,
            })
          }
        >
          ＋ 새 글 쓰기
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-y border-ink py-2">
        <div className="flex gap-4 sm:gap-6">
          {groups.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === group}
              className="py-2 text-sm text-muted aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline aria-pressed:underline-offset-4"
              onClick={() => {
                setGroup(name);
                setNotice("");
              }}
            >
              {name}{" "}
              <span className="font-mono text-xs">
                {entries.filter((e) => inGroup(e, name)).length}
              </span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          aria-label="글 검색"
          placeholder="제목, 카테고리 검색"
          onChange={(event) => setQuery(event.target.value)}
          className="w-full py-2 text-base sm:w-44 sm:text-sm"
        />
      </div>
      {notice && (
        <output className="block border-b border-rule py-4 text-sm">
          {notice}
        </output>
      )}
      {!matching.length && (
        <p className="py-20 text-center text-muted">
          {query
            ? "검색 결과가 없습니다."
            : group === "휴지통"
              ? "휴지통이 비어 있습니다."
              : "아직 글이 없습니다."}
        </p>
      )}
      <ul>
        {matching.map((entry) => {
          const article = currentArticle(entry);
          return (
            <li
              key={entry.id}
              className="flex items-center gap-3 border-b border-rule sm:gap-6"
            >
              <button
                type="button"
                className="group flex min-w-0 flex-1 flex-col gap-1 py-5 text-left sm:flex-row sm:items-center sm:gap-5"
                onClick={() => open(entry)}
              >
                <span className="w-28 shrink-0 font-mono text-[11px] tracking-wider text-muted uppercase">
                  {categories[article.category]}
                </span>
                <span className="min-w-0 flex-1 text-lg font-medium break-all group-hover:underline">
                  {article.title || "제목 없는 글"}
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {status(entry)}
                </span>
              </button>
              {entry.live && !entry.deleted && (
                <Link
                  href={`/${entry.live.category}/${entry.live.slug}`}
                  className="py-3 text-xs hover:underline"
                  target="_blank"
                >
                  보기 ↗
                </Link>
              )}
              <button
                type="button"
                onClick={() => open(entry)}
                className="shrink-0 py-3 text-sm underline underline-offset-4"
              >
                {entry.deleted ? "복원하기" : "편집"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
