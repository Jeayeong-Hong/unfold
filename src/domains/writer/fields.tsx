import { type Article, categories, topics } from "@/domains/post/article";

export type Patch = (partial: Partial<Article>) => void;
const notes = [
  ["distillery", "증류소"],
  ["place", "지역"],
  ["style", "스타일"],
  ["palate", "맛 · Palate"],
  ["finish", "여운 · Finish"],
  ["age", "숙성 연수"],
  ["abv", "도수 (%)"],
] as const;
const fieldStyle =
  "mt-1 block w-full border-b border-rule py-2 text-base text-ink focus:border-ink sm:text-sm";

export const Fields = ({
  article,
  update,
  locked,
}: {
  article: Article;
  update: Patch;
  locked: boolean;
}) => {
  const whisky = article.category === "whisky";
  const input = (key: keyof Article, label: string, placeholder = "") => (
    <label className="block min-w-0 text-xs text-muted" key={key}>
      {label}
      <input
        className={fieldStyle}
        value={article[key]}
        maxLength={120}
        disabled={key === "slug" && locked}
        placeholder={placeholder}
        onChange={(event) => update({ [key]: event.target.value })}
      />
    </label>
  );
  return (
    <aside className="min-w-0 space-y-5 border-t border-rule pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
      <h2 className="font-mono text-xs tracking-wider">PUBLISH / 발행 설정</h2>
      <label className="block text-xs text-muted">
        카테고리
        <select
          className={fieldStyle}
          disabled={locked}
          value={article.category}
          onChange={(event) => {
            const category = event.target.value as Article["category"];
            update({
              category,
              topic: "개발 일반",
              photo: category === "whisky" ? "whisky" : "",
              place: "",
            });
          }}
        >
          {Object.entries(categories).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {article.category === "development" && (
        <label className="block text-xs text-muted">
          개발 주제
          <select
            className={fieldStyle}
            value={article.topic}
            onChange={(event) =>
              update({ topic: event.target.value as Article["topic"] })
            }
          >
            {topics.map((topic) => (
              <option key={topic}>{topic}</option>
            ))}
          </select>
        </label>
      )}
      {input("slug", "글 주소", "비워두면 자동 생성")}
      {locked && (
        <p className="text-xs leading-5 text-muted">
          공개 중인 글은 기존 링크를 유지합니다.
        </p>
      )}
      {input("label", "분류 문구", categories[article.category].toUpperCase())}
      <label className="block text-xs text-muted">
        {whisky ? "향 · Nose / 요약" : "목록 요약"}
        <textarea
          rows={3}
          className={fieldStyle}
          value={article.summary}
          maxLength={400}
          placeholder="비워두면 본문 첫 부분을 사용합니다"
          onChange={(event) => update({ summary: event.target.value })}
        />
      </label>
      {whisky ? (
        notes.map(([key, label]) => input(key, label))
      ) : (
        <>
          {article.category === "travel" &&
            input("place", "장소", "도시, 국가")}
          <label className="block text-xs text-muted">
            대표 사진
            <select
              className={fieldStyle}
              value={article.photo}
              onChange={(event) =>
                update({ photo: event.target.value as Article["photo"] })
              }
            >
              <option value="">없음</option>
              <option value="kyoto">교토 골목</option>
              <option value="flight">비행기 날개</option>
              <option value="whisky">위스키</option>
            </select>
          </label>
        </>
      )}
    </aside>
  );
};
