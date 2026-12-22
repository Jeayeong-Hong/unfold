import Link from "next/link";
import { postsFor } from "@/domains/post/posts";

const prompt = [
  "$ whoami",
  "frontend-developer",
  "",
  "$ ls interests/",
  "Next.js",
  "React",
  "TypeScript",
  "UI/UX",
  "Interaction",
  "",
  "$ git status",
  "On branch main",
  "Always learning.",
  "",
  "$ ▉",
].join("\n");

export const DevelopmentScene = async () => {
  const posts = await postsFor("development");
  return (
    <section
      aria-labelledby="development-title"
      className="min-h-[calc(100dvh-126px)] bg-[#111] px-5 py-10 text-[#ededed] sm:px-[5vw]"
    >
      <div className="mx-auto grid max-w-[1320px] gap-8 md:grid-cols-[minmax(0,1fr)_minmax(240px,26%)] lg:gap-11">
        <div>
          <p className="font-mono text-xs tracking-[.105em] text-[#aaa]">
            DEVELOPMENT / ARCHIVE
          </p>
          <h1
            id="development-title"
            className="my-5 font-mono text-[clamp(39px,5.9vw,84px)] leading-[1.04] font-medium tracking-[-.075em]"
          >
            Notes from
            <br />
            the terminal<span className="text-neutral-500">_</span>
          </h1>
          <p className="max-w-[560px] text-[15px] leading-[1.7] break-keep text-[#a8a8a8]">
            코드를 작성하는 과정에서 발견한 문제, 해결 과정, 그리고 더 나은
            사용자 경험에 대한 기록.
          </p>
          <div className="mt-10 flex justify-between border-b border-neutral-700 pb-3 font-mono text-xs text-[#aaa]">
            <span>Latest entries</span>
            <span>{String(posts.length).padStart(2, "0")} ARTICLES</span>
          </div>
          {!posts.length && (
            <p className="py-8 text-neutral-400">아직 공개한 글이 없습니다.</p>
          )}
          <ul>
            {posts.map((post) => (
              <li key={post.slug} className="border-b border-neutral-700/80">
                <Link
                  href={`/development/${post.slug}`}
                  className="group flex wrap-anywhere items-center justify-between gap-4 py-6"
                >
                  <div>
                    <p className="font-mono text-[11px] text-[#aaa]">
                      {post.label}
                    </p>
                    <h2 className="my-2 text-[22px] font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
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
        <aside className="mt-4 hidden md:block">
          <div className="border border-[#444] bg-[#181818] font-mono text-xs">
            <p className="flex gap-4 border-b border-[#444] p-4 text-[11px] text-neutral-300">
              <span aria-hidden="true">○ ○ ○</span>jaeyeong@journal
            </p>
            <pre className="whitespace-pre-wrap p-4 py-6 leading-[1.85]">
              {prompt}
            </pre>
            <p className="flex justify-between border-t border-[#444] p-3.5 text-[11px] text-neutral-300">
              <span>~/journal</span>
              <span>UTF-8</span>
            </p>
          </div>
          <p className="mt-6 border-t border-neutral-700 py-4 text-sm leading-[1.7] text-neutral-400">
            사용자의 불편함에서 코드의 실마리를 찾고, 경험을 개선하는 과정을
            기록합니다.
          </p>
        </aside>
      </div>
    </section>
  );
};
