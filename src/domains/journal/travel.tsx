import Link from "next/link";
import { Photo } from "@/components/photo";
import { postsFor } from "@/domains/post/posts";

export const TravelScene = async () => {
  const [featured, ...entries] = await postsFor("travel");
  if (!featured)
    return (
      <p className="m-auto p-12 text-muted">
        아직 공개한 여행 기록이 없습니다.
      </p>
    );
  return (
    <section
      aria-labelledby="travel-title"
      className="mx-auto w-full max-w-[1464px] wrap-anywhere px-5 pb-14 pt-8 sm:px-[5vw] sm:pt-14"
    >
      <div className="mb-[30px] flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs tracking-[.105em] text-muted">
            TRAVEL / PLACES &amp; MEMORIES
          </p>
          <h1
            id="travel-title"
            className="mt-2 font-serif text-[clamp(47px,6vw,90px)] leading-none tracking-[-.055em]"
          >
            Somewhere else.
          </h1>
        </div>
        <p className="max-w-[240px] text-[15px] leading-relaxed break-keep text-muted">
          익숙한 일상을 벗어나 만난 풍경과 기억.
        </p>
      </div>
      <div className="grid gap-4 border-y border-ink py-4 md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <figure className="relative min-h-[270px] overflow-hidden md:h-[clamp(350px,32vw,456px)]">
          {featured.photo ? (
            <Photo
              name={featured.photo}
              sizes="(max-width: 767px) 90vw, 60vw"
              preload
            />
          ) : (
            <div className="grid h-full min-h-[270px] place-items-center bg-ink font-serif text-6xl text-paper">
              Travel
            </div>
          )}
          <figcaption className="absolute bottom-5 left-6 bg-[#191919]/80 px-2 py-1 font-mono text-xs text-white">
            {featured.place?.toUpperCase() || featured.label}
          </figcaption>
        </figure>
        <div className="flex flex-col justify-center py-5 md:border-l md:border-rule md:px-6">
          <p className="font-mono text-xs tracking-[.1em] text-muted">
            {featured.label}
          </p>
          <h2 className="mt-3 mb-6 max-w-[9ch] font-serif text-[clamp(42px,4.5vw,70px)] leading-[.98] tracking-[-.045em]">
            {featured.title}
            {featured.slug === "a-quiet-morning-in-kyoto" &&
              !featured.title.endsWith(".") &&
              "."}
          </h2>
          <p className="mb-5 text-[15px] leading-[1.75] break-keep text-[#555]">
            {featured.summary}
          </p>
          <Link
            href={`/travel/${featured.slug}`}
            className="self-start border-b border-ink pb-1.5 text-sm hover:opacity-70"
          >
            여행 기록 읽기
          </Link>
        </div>
      </div>
      <ul className="mt-6 grid gap-[22px] sm:grid-cols-2">
        {entries.map((post) => (
          <li key={post.slug} className="border-b border-rule pb-4">
            <Link
              className="group grid grid-cols-[112px_1fr] gap-4"
              href={`/travel/${post.slug}`}
            >
              <div className="relative h-[92px]">
                {post.photo ? (
                  <Photo name={post.photo} sizes="112px" />
                ) : (
                  <div className="grid h-full place-items-center bg-ink font-serif text-paper">
                    Travel
                  </div>
                )}
              </div>
              <div>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  {post.label}
                </p>
                <h2 className="my-1.5 text-[17px] font-semibold tracking-tight group-hover:underline">
                  {post.title}
                </h2>
                <p className="font-mono text-[11px] text-muted">{post.place}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
