import Link from "next/link";
import { categories, currentArticle, type Entry } from "@/domains/post/article";

const status = (item: Entry) =>
  item.deleted
    ? "휴지통"
    : item.live
      ? item.draft
        ? "수정 중"
        : "발행됨"
      : "초안";

type Props = {
  entry: Entry;
  checked: boolean;
  toggle: (checked: boolean, range: boolean) => void;
  onOpen: () => void;
};
export const EntryRow = ({ entry, checked, toggle, onOpen }: Props) => {
  const article = currentArticle(entry);
  return (
    <li className="flex items-center gap-3 border-b border-rule px-3 has-checked:bg-black/[.04] sm:gap-5 sm:px-5">
      <label className="-m-2.5 flex shrink-0 cursor-pointer p-2.5">
        <input
          type="checkbox"
          className="size-4 cursor-pointer accent-ink"
          aria-label={`${article.title || "제목 없는 글"} 선택`}
          checked={checked}
          onChange={(event) =>
            toggle(
              event.target.checked,
              event.nativeEvent instanceof MouseEvent &&
                event.nativeEvent.shiftKey,
            )
          }
        />
      </label>
      <button
        type="button"
        className="group flex min-w-0 flex-1 flex-col gap-1 py-5 text-left sm:flex-row sm:items-center sm:gap-5"
        onClick={onOpen}
      >
        <span className="sm:w-28 shrink-0 font-mono text-[11px] tracking-wider text-muted uppercase">
          {categories[article.category]}
          {article.category === "development" && (
            <span className="ml-2 inline-block whitespace-nowrap font-sans tracking-normal normal-case sm:mt-1 sm:ml-0 sm:block">
              {article.topic}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 text-base sm:text-lg font-medium wrap-anywhere break-keep group-hover:underline">
          {article.title || "제목 없는 글"}
        </span>
        <span className="shrink-0 text-xs text-muted">{status(entry)}</span>
      </button>
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        {entry.live && !entry.deleted && (
          <Link
            href={`/${entry.live.category}/${entry.live.slug}`}
            className="py-3 text-xs hover:underline"
            target="_blank"
          >
            보기<span className="sr-only"> (새 탭)</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onOpen}
          className="py-3 text-sm underline underline-offset-4"
        >
          {entry.deleted ? "복원하기" : "편집"}
        </button>
      </div>
    </li>
  );
};
