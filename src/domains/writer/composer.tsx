import { useRef } from "react";
import type { Article } from "@/domains/post/article";
import { ArticleContent } from "@/domains/post/article-content";
import type { Patch } from "./fields";

const tools = [
  ["소제목", "## ", "", "소제목"],
  ["굵게", "**", "**", "강조할 문구"],
  ["인용", "> ", "", "인용문"],
  ["목록", "- ", "", "목록 항목"],
  ["코드", "\n\x60\x60\x60\n", "\n\x60\x60\x60\n", "코드"],
  ["링크", "[", "](https://)", "링크 문구"],
  ["이미지", "![", "](https://)", "이미지 설명"],
] as const;
export const Composer = ({
  article,
  update,
  preview,
}: {
  article: Article;
  update: Patch;
  preview: boolean;
}) => {
  const area = useRef<HTMLTextAreaElement>(null);
  const insert = (prefix: string, suffix: string, hint: string) => {
    const node = area.current;
    if (!node) return;
    const { selectionStart: start, selectionEnd: end, value } = node;
    const selected = value.slice(start, end) || hint;
    const line =
      prefix.endsWith(" ") && start > 0 && value[start - 1] !== "\n"
        ? "\n"
        : "";
    const from = start + prefix.length + line.length;
    update({
      body:
        value.slice(0, start) +
        line +
        prefix +
        selected +
        suffix +
        value.slice(end),
    });
    requestAnimationFrame(() => {
      node.focus();
      node.setSelectionRange(from, from + selected.length);
    });
  };
  if (preview)
    return (
      <article className="mx-auto min-h-96 w-full max-w-3xl wrap-anywhere">
        <ArticleContent post={article} preview />
      </article>
    );
  return (
    <div className="min-w-0">
      <input
        aria-label="제목"
        maxLength={120}
        placeholder="제목을 입력하세요"
        className="w-full bg-transparent pb-5 font-serif text-3xl tracking-tight placeholder:text-[#969690] sm:text-5xl"
        value={article.title}
        onChange={(event) => update({ title: event.target.value })}
      />
      <div className="flex flex-wrap items-center gap-x-5 border-y border-rule py-1">
        {tools.map(([name, prefix, suffix, hint]) => (
          <button
            type="button"
            key={name}
            onClick={() => insert(prefix, suffix, hint)}
            className="py-2 text-sm hover:underline"
          >
            {name}
          </button>
        ))}
        <span className="ml-auto font-mono text-[11px] text-muted">
          MARKDOWN
        </span>
      </div>
      <textarea
        aria-label="본문"
        ref={area}
        className="block min-h-[42dvh] w-full resize-y py-6 text-base leading-8 sm:min-h-[52dvh] sm:text-lg"
        placeholder="기록하고 싶은 이야기를 적어보세요."
        maxLength={100000}
        value={article.body}
        onChange={(event) => update({ body: event.target.value })}
      />
      <p className="border-t border-rule py-3 text-right font-mono text-xs text-muted">
        {article.body.length.toLocaleString("ko-KR")}자
      </p>
    </div>
  );
};
