"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { JournalDialog } from "@/components/journal-dialog";
import type { Whisky } from "./whisky-data";

type WhiskyToolsProps = {
  whiskies: Whisky[];
  slug: string;
  disabled: boolean;
  onSelect: (page: number) => void;
};

export const WhiskyTools = ({
  disabled,
  onSelect,
  whiskies,
  slug,
}: WhiskyToolsProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const keyword = query.trim().toLowerCase();
  const matches = whiskies.filter((item) =>
    [
      item.name,
      item.region,
      item.label,
      item.style,
      item.nose,
      item.palate,
      item.finish,
    ].some((text) => text.toLowerCase().includes(keyword)),
  );
  const showResults = focused && keyword.length > 0;

  const select = (index: number) => {
    setQuery("");
    setFocused(false);
    dialog.current?.close();
    onSelect(index);
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h1
        id="whisky-title"
        className="font-serif text-[clamp(29px,3vw,43px)] tracking-tight"
      >
        Tasting Journal
      </h1>
      <div className="flex w-full items-center gap-4 text-[13px] sm:w-auto sm:gap-6">
        <search className="relative min-w-0 flex-1 sm:w-40">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (keyword && matches.length)
                select(whiskies.indexOf(matches[0]));
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setFocused(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                search.current?.focus();
              }
            }}
          >
            <label className="flex items-center gap-2 border-b border-white/35 py-1.5 focus-within:border-paper">
              <span
                aria-hidden="true"
                className="relative size-3 shrink-0 rounded-full border border-current after:absolute after:-right-1 after:-bottom-0.5 after:h-px after:w-1.5 after:rotate-45 after:bg-current"
              />
              <input
                ref={search}
                type="search"
                aria-label="위스키 검색"
                placeholder="검색"
                disabled={disabled}
                value={query}
                onFocus={() => setFocused(true)}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setFocused(true);
                }}
                className="w-full min-w-0 bg-transparent text-base placeholder:text-[#ccc] focus-visible:outline-none sm:text-[13px]"
              />
            </label>
            {showResults && (
              <div className="absolute top-full left-0 mt-1 w-52 max-w-[80vw] border border-white/25 bg-[#292928] px-3 shadow-md">
                {matches.length === 0 && (
                  <output className="block py-3">검색 결과가 없습니다.</output>
                )}
                {matches.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    className="block w-full border-b border-white/15 py-3 text-left last:border-0 hover:underline"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => select(whiskies.indexOf(item))}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </form>
        </search>
        <button
          className="shrink-0 py-2 hover:underline hover:underline-offset-4"
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          disabled={disabled}
        >
          목차
        </button>
        <Link
          className="shrink-0 py-2 hover:underline"
          href={`/whisky/${slug}`}
        >
          글 읽기
        </Link>
        <p className="hidden lg:block shrink-0 font-mono text-[10px] tracking-widest text-[#deded7] sm:text-[11px]">
          THE WHISKY COLLECTION
        </p>
      </div>
      <JournalDialog dialog={dialog} id="tasting-index" title="Tasting index">
        <ol>
          {whiskies.map((item, index) => (
            <li key={item.slug} className="border-b border-rule">
              <button
                type="button"
                className="flex w-full justify-between py-4 text-left hover:underline"
                onClick={() => select(index)}
              >
                {item.name}
                <small className="font-mono text-muted">
                  PAGE {String(index * 2 + 2).padStart(2, "0")}
                </small>
              </button>
            </li>
          ))}
        </ol>
      </JournalDialog>
    </div>
  );
};
