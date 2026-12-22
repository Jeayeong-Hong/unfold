import { postsFor } from "@/domains/post/posts";
import { WhiskyScene } from "./whisky-scene";

export const WhiskyJournal = async () => {
  const whiskies = (await postsFor("whisky")).map(
    ({
      slug,
      title,
      place,
      label,
      summary,
      distillery,
      age,
      abv,
      style,
      palate,
      finish,
    }) => ({
      slug,
      name: title,
      region: place ?? "",
      label,
      nose: summary,
      distillery,
      age,
      abv,
      style,
      palate,
      finish,
    }),
  );
  if (!whiskies.length)
    return (
      <p className="m-auto p-12 text-muted">
        아직 공개한 테이스팅 노트가 없습니다.
      </p>
    );
  return (
    <WhiskyScene
      key={whiskies.map((w) => w.slug).join("/")}
      whiskies={whiskies}
    />
  );
};
