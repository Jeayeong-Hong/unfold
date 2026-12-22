"use client";

import Link from "next/link";
import { useState } from "react";
import { type Article, topics } from "@/domains/post/article";

type Preview = Pick<Article, "slug" | "title" | "label" | "topic" | "summary">;
const filters = ["전체", ...topics] as const;

export const DevelopmentEntries = ({ posts }: { posts: Preview[] }) => {
  const [selected, setSelected] = useState<(typeof filters)[number]>("전체");
  const visible =
    selected === "전체"
      ? posts
      : posts.filter((post) => post.topic === selected);

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between font-mono text-xs text-[#aaa]">
        <span>Topics</span>
        <span aria-live="polite">
          {String(visible.length).padStart(2, "0")}{" "}
          {visible.length === 1 ? "ARTICLE" : "ARTICLES"}
        </span>
      </div>
      <fieldset className="mt-3 flex min-w-0 flex-wrap gap-1.5 sm:gap-2 border-b border-neutral-700 pb-5">
        <legend className="sr-only">개발 주제</legend>
        {filters.map((topic) => {
          const count =
            topic === "전체"
              ? posts.length
              : posts.filter((post) => post.topic === topic).length;
          return (
            <button
              key={topic}
              type="button"
              aria-pressed={selected === topic}
              onClick={() => setSelected(topic)}
              className="flex items-center gap-1.5 border border-neutral-700 px-2 py-2 text-xs sm:text-[13px] sm:gap-2 sm:px-3 text-neutral-300 transition-colors hover:border-neutral-400 aria-pressed:border-paper aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink motion-reduce:transition-none"
            >
              {topic}{" "}
              <span className="font-mono text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </fieldset>
      {!visible.length && (
        <div className="py-12 text-sm text-neutral-400">
          <p>
            {selected === "전체"
              ? "아직 공개한 글이 없습니다."
              : "이 주제로 발행한 글이 아직 없습니다."}
          </p>
          {selected !== "전체" && (
            <button
              type="button"
              className="mt-3 py-2 text-paper underline underline-offset-4"
              onClick={() => setSelected("전체")}
            >
              전체 글 보기
            </button>
          )}
        </div>
      )}
      <ul>
        {visible.map((post) => (
          <li key={post.slug} className="border-b border-neutral-700/80">
            <Link
              href={`/development/${post.slug}`}
              className="group flex wrap-anywhere items-center justify-between gap-4 py-6"
            >
              <div>
                <p className="font-mono text-[11px] text-[#aaa]">
                  {post.topic !== post.label && (
                    <span className="mr-3 border-r border-neutral-700 pr-3 text-neutral-300">
                      {post.topic}
                    </span>
                  )}
                  {post.label}
                </p>
                <h2 className="my-2 text-xl sm:text-[22px] break-keep font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
                  {post.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#a8a8a8]">
                  {post.summary}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="p-2 font-mono text-xl text-neutral-400"
              >
                +
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};
