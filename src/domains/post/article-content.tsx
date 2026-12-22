import type { ReactNode } from "react";
import { Photo } from "@/components/photo";
import { type Article, categories } from "./article";
import { ArticleBody } from "./markdown";

export const ArticleContent = ({
  post,
  children,
  preview = false,
}: {
  post: Article;
  children?: ReactNode;
  preview?: boolean;
}) => {
  const whisky = post.category === "whisky" ? post : null;
  return (
    <>
      <p className="font-mono text-xs tracking-widest text-muted">
        {post.category === "development" && post.topic !== post.label && (
          <span className="mr-3 border-r border-rule pr-3 tracking-normal text-ink">
            {post.topic}
          </span>
        )}
        {post.label || categories[post.category].toUpperCase()}
      </p>
      <h1 className="mt-3 mb-7 font-serif text-5xl leading-tight tracking-tight sm:text-6xl">
        {post.title || "제목 없는 글"}
      </h1>
      {post.photo && (
        <div className="relative mb-8 aspect-[3/2]">
          <Photo
            name={post.photo}
            sizes="(max-width: 767px) 90vw, 700px"
            preload={!preview}
          />
        </div>
      )}
      {children ?? (
        <ArticleBody body={post.body || "작성한 내용이 여기에 표시됩니다."} />
      )}
      {whisky && (
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-rule pt-6 sm:gap-x-12">
          <dt>Distillery</dt>
          <dd>
            {[whisky.distillery, whisky.place].filter(Boolean).join(" · ") ||
              "—"}
          </dd>
          <dt>Nose</dt>
          <dd>{whisky.summary}</dd>
          {whisky.style && (
            <>
              <dt>Style</dt>
              <dd>{whisky.style}</dd>
            </>
          )}
          <dt>Palate</dt>
          <dd>{whisky.palate || "—"}</dd>
          <dt>Finish</dt>
          <dd>{whisky.finish || "—"}</dd>
          <dt>Age · ABV</dt>
          <dd>
            {[
              whisky.age && `${whisky.age} years`,
              whisky.abv && `${whisky.abv}%`,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </dd>
        </dl>
      )}
    </>
  );
};
