"use client";

import { useCallback, useEffect, useState } from "react";
import {
  type Change,
  currentArticle,
  type Entry,
  moveEntry,
} from "@/domains/post/article";
import { manageTrash, saveEntry } from "./actions";
import { Composer } from "./composer";
import { Fields, type Patch } from "./fields";

const prompts = {
  purge:
    "영구 삭제하면 공개본과 초안을 글 관리에서 다시 복원할 수 없습니다. 삭제할까요?",
  trash: "휴지통으로 이동할까요? 공개된 글은 사이트에서도 내려갑니다.",
  restore: "삭제 전 상태로 복원할까요? 발행했던 글은 다시 공개됩니다.",
  discard: "수정 중인 초안을 버리고 공개본으로 돌아갈까요?",
  unpublish: "공개를 중단하고 비공개 초안으로 바꿀까요?",
};
const messages = {
  purge: "영구 삭제했습니다.",
  trash: "글을 휴지통에 옮겼습니다.",
  restore: "글을 복원했습니다.",
  discard: "초안을 버리고 공개본으로 돌아갔습니다.",
  unpublish: "글을 비공개 초안으로 바꿨습니다.",
  publish: "글을 발행했습니다.",
};
type Props = {
  entry: Entry;
  onSave: (entry: Entry) => void;
  onClose: (notice: string) => void;
};

export const Editor = ({ entry, onSave, onClose }: Props) => {
  const [article, setArticle] = useState(() => currentArticle(entry));
  const [preview, setPreview] = useState(entry.deleted);
  const [pending, setPending] = useState<Change | "closing" | null>(null);
  const [error, setError] = useState("");
  const dirty =
    JSON.stringify(article) !== JSON.stringify(currentArticle(entry));
  const update: Patch = (partial) => {
    setArticle((old) => ({ ...old, ...partial }));
    setError("");
  };
  const save = useCallback(
    async (change: Change, close = false) => {
      if (pending) return;
      if (
        change !== "draft" &&
        change !== "publish" &&
        !window.confirm(prompts[change])
      )
        return;
      setPending(close ? "closing" : change);
      setError("");
      try {
        if (change === "trash" || change === "restore" || change === "purge") {
          const result = await manageTrash(
            [{ id: entry.id, revision: entry.revision }],
            change,
          );
          if (result.error) return setError(result.error);
          onSave(moveEntry(entry, change));
          onClose(messages[change]);
          return;
        }
        const result = await saveEntry({
          id: entry.id,
          revision: entry.revision,
          change,
          article,
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        onSave(result.entry);
        if (change !== "draft") onClose(messages[change]);
        else if (close) onClose("초안을 저장했습니다.");
      } catch {
        setError("저장하지 못했습니다. 작성 내용은 이 창에 남아 있습니다.");
      } finally {
        setPending(null);
      }
    },
    [pending, entry, article, onSave, onClose],
  );
  const autoSave = useCallback(() => {
    if (dirty && !pending && !entry.deleted) void save("draft");
  }, [dirty, pending, entry.deleted, save]);
  useEffect(() => {
    if (!dirty || pending || error) return;
    const timer = window.setTimeout(autoSave, 2500);
    return () => window.clearTimeout(timer);
  }, [autoSave, dirty, pending, error]);
  useEffect(() => {
    const leave = (event: BeforeUnloadEvent) => {
      if (dirty || pending) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        autoSave();
      }
    };
    const navigate = (event: MouseEvent) => {
      if (
        !(dirty || pending) ||
        !(event.target instanceof Element) ||
        !event.target.closest("a[href]")
      )
        return;
      if (!window.confirm("저장되지 않은 변경 사항이 있습니다. 이동할까요?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", leave);
    document.addEventListener("keydown", shortcut);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("keydown", shortcut);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, pending, autoSave]);
  const primary =
    "bg-ink px-5 py-3 font-semibold text-paper hover:bg-neutral-700 disabled:opacity-50";
  return (
    <section className="mx-auto w-full max-w-[1220px] px-5 py-7 sm:px-10 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink pb-4 text-sm">
        <button
          type="button"
          className="py-2 hover:underline"
          disabled={!!pending}
          onClick={() => (dirty ? void save("draft", true) : onClose(""))}
        >
          ← 글 목록
        </button>
        <output className="text-xs text-muted sm:mr-auto">
          {pending
            ? "저장 중…"
            : entry.deleted
              ? "휴지통"
              : dirty
                ? "저장 전"
                : entry.draft
                  ? "초안 저장됨"
                  : entry.live
                    ? "발행됨"
                    : "새 글"}
        </output>
        {entry.deleted ? (
          <div className="flex items-center gap-6">
            <button
              type="button"
              className="py-2 text-muted underline underline-offset-4"
              disabled={!!pending}
              onClick={() => save("purge")}
            >
              영구 삭제
            </button>
            <button
              type="button"
              className={primary}
              disabled={!!pending}
              onClick={() => save("restore")}
            >
              복원
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <button
              type="button"
              className="py-2 hover:underline"
              onClick={() => setPreview(!preview)}
            >
              {preview ? "편집하기" : "미리보기"}
            </button>
            <button
              type="button"
              onClick={() => save("draft")}
              className="py-2 hover:underline disabled:text-muted"
              disabled={!!pending || !dirty}
            >
              임시 저장
            </button>
            <button
              type="button"
              className={primary}
              disabled={!!pending || (!dirty && !entry.draft)}
              onClick={() => save("publish")}
            >
              {entry.live ? "수정 발행" : "발행하기"}
            </button>
          </div>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 border-l-2 border-ink bg-black/5 px-4 py-3 text-sm"
        >
          {error}
        </p>
      )}
      {entry.live && !entry.deleted && (
        <p className="mt-4 text-sm text-muted">
          수정 발행 전까지는 기존 공개본이 유지됩니다.
        </p>
      )}
      <fieldset
        disabled={!!pending && pending !== "draft"}
        className={
          preview
            ? "my-10 min-w-0"
            : "my-9 grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_280px]"
        }
      >
        <Composer article={article} update={update} preview={preview} />
        {!preview && (
          <Fields article={article} update={update} locked={!!entry.live} />
        )}
      </fieldset>
      {!entry.deleted && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-4 text-xs text-muted">
          <p>입력을 멈추면 초안이 자동 저장됩니다. · Ctrl / ⌘ + S</p>
          <div className="flex gap-5">
            {entry.live && entry.draft && (
              <button
                type="button"
                disabled={!!pending}
                className="py-2 hover:underline"
                onClick={() => save("discard")}
              >
                수정 취소
              </button>
            )}
            {entry.live && !entry.draft && (
              <button
                type="button"
                disabled={!!pending || dirty}
                className="py-2 hover:underline"
                onClick={() => save("unpublish")}
              >
                비공개로 전환
              </button>
            )}
            {(entry.live || entry.draft) && (
              <button
                type="button"
                disabled={!!pending || dirty}
                className="py-2 underline underline-offset-4 disabled:opacity-40"
                onClick={() => save("trash")}
              >
                삭제
              </button>
            )}
            {dirty && (
              <button
                type="button"
                disabled={!!pending}
                className="py-2 underline"
                onClick={() => {
                  if (window.confirm("저장하지 않은 변경 사항을 버릴까요?"))
                    onClose("");
                }}
              >
                저장 안 하고 닫기
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
