"use client";

import { useRef, useState, useTransition } from "react";
import {
  categories,
  currentArticle,
  type Entry,
  moveEntry,
  type TrashChange,
  topics,
} from "@/domains/post/article";
import { logout, manageTrash } from "./actions";
import { Editor } from "./editor";
import { EntryRow } from "./entry-row";
import { SelectionBar } from "./selection-bar";

const notices = {
  trash: "휴지통으로 옮겼습니다.",
  restore: "복원했습니다.",
  purge: "영구 삭제했습니다.",
};

const groups = ["전체", "초안", "발행됨", "휴지통"] as const;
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
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState(new Set<string>());
  const [pending, startTransition] = useTransition();
  const anchor = useRef<number | null>(null);
  const resetSelection = () => {
    setNotice("");
    anchor.current = null;
    setSelected(new Set());
  };
  const matching = entries.filter((entry) => {
    const article = currentArticle(entry);
    return (
      inGroup(entry, group) &&
      (!category ||
        article.category === category ||
        (article.category === "development" && article.topic === category)) &&
      [
        article.title,
        article.label,
        categories[article.category],
        article.category === "development" ? article.topic : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  const toggle = (index: number, checked: boolean, range: boolean) => {
    const from = range ? (anchor.current ?? index) : index;
    const next = new Set(selected);
    for (const entry of matching.slice(
      Math.min(from, index),
      Math.max(from, index) + 1,
    )) {
      if (checked) next.add(entry.id);
      else next.delete(entry.id);
    }
    anchor.current = index;
    setSelected(next);
    setNotice("");
  };
  const apply = (action: TrashChange) => {
    const selection = matching
      .filter(({ id }) => selected.has(id))
      .map(({ id, revision }) => ({ id, revision }));
    if (!selection.length || pending) return;
    startTransition(async () => {
      try {
        const result = await manageTrash(selection, action);
        if (result.error) return setNotice(result.error);
        setEntries((previous) =>
          previous.flatMap((entry) => {
            if (!selected.has(entry.id)) return [entry];
            return action === "purge" ? [] : [moveEntry(entry, action)];
          }),
        );
        resetSelection();
        setNotice(`글 ${selection.length}개를 ${notices[action]}`);
      } catch {
        setNotice("연결이 끊겼습니다. 새로고침 후 글 상태를 확인해 주세요.");
      }
    });
  };
  const open = (entry: Entry) => {
    resetSelection();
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
            setCategory("");
            setQuery("");
          }
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <section
      aria-busy={pending}
      className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-10 sm:py-16"
    >
      <fieldset disabled={pending} className="min-w-0">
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
          <div className="flex flex-wrap gap-x-4 sm:gap-x-6">
            {groups.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === group}
                className="py-2 text-sm text-muted aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:underline aria-pressed:underline-offset-4"
                onClick={() => {
                  setGroup(name);
                  resetSelection();
                }}
              >
                {name}{" "}
                <span className="font-mono text-xs">
                  {entries.filter((e) => inGroup(e, name)).length}
                </span>
              </button>
            ))}
          </div>
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <select
              className="max-w-[46%] shrink-0 cursor-pointer bg-paper py-2 text-sm"
              value={category}
              aria-label="카테고리 필터"
              onChange={(event) => {
                setCategory(event.target.value);
                resetSelection();
              }}
            >
              <option value="">모든 카테고리</option>
              {Object.entries(categories).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
              <optgroup label="개발 주제">
                {topics.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </optgroup>
            </select>
            <input
              type="search"
              value={query}
              aria-label="글 검색"
              placeholder="제목, 주제 검색"
              onChange={(event) => {
                setQuery(event.target.value);
                resetSelection();
              }}
              className="min-w-0 flex-1 border-l border-rule py-1 pl-3 text-base sm:w-44 sm:text-sm"
            />
          </div>
        </div>
        {matching.length > 0 && (
          <SelectionBar
            total={matching.length}
            count={selected.size}
            trash={group === "휴지통"}
            pending={pending}
            onSelect={(checked) => {
              resetSelection();
              if (checked)
                setSelected(new Set(matching.map((item) => item.id)));
            }}
            onApply={apply}
          />
        )}
        {notice && (
          <output className="block border-b border-rule py-4 text-sm">
            {notice}
          </output>
        )}
        {!matching.length && (
          <p className="py-20 text-center text-muted">
            {query || category
              ? "검색 결과가 없습니다."
              : group === "휴지통"
                ? "휴지통이 비어 있습니다."
                : "아직 글이 없습니다."}
          </p>
        )}
        <ul inert={pending}>
          {matching.map((entry, index) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              checked={selected.has(entry.id)}
              toggle={(checked, range) => toggle(index, checked, range)}
              onOpen={() => open(entry)}
            />
          ))}
        </ul>
      </fieldset>
    </section>
  );
};
