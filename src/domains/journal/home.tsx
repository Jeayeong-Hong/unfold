import { SceneLink } from "@/components/journal-shell";
import { Photo } from "@/components/photo";
import { chapters } from "@/config/journal";

const code = [
  "function create() {",
  "  const ideas = [];",
  "  while (curious) {",
  "    ideas.push(learn());",
  "    build(ideas);",
  "  }",
  "  return experience;",
  "}",
].join("\n");

export const HomeScene = () => (
  <section
    aria-labelledby="home-title"
    className="mx-auto w-full max-w-[1464px] px-5 pb-12 pt-9 sm:px-[5vw] lg:pt-[76px]"
  >
    <div className="mb-8 flex flex-col gap-5 lg:mb-[46px] lg:flex-row lg:items-end lg:justify-between">
      <h1
        id="home-title"
        className="font-serif text-[clamp(48px,9vw,112px)] leading-[.91] tracking-[-.07em] lg:text-[clamp(54px,7vw,112px)]"
      >
        Things I<br />
        <em>care about.</em>
      </h1>
      <div className="pb-1 text-[15px] leading-[1.8] break-keep text-[#555]">
        <p>
          개발하고, 맛보고, 여행하며.
          <br />
          관심을 두고 살아가는 것들을 기록합니다.
        </p>
        <p className="mt-4 font-mono text-[13px] text-ink">
          A personal journal by Jaeyeong.
        </p>
      </div>
    </div>
    <div className="grid gap-5 border-t border-ink pt-[18px] sm:grid-cols-3">
      {chapters.slice(1).map((chapter) => (
        <SceneLink
          key={chapter.href}
          href={chapter.href}
          className="group block min-w-0"
        >
          <div className="relative h-[205px] overflow-hidden bg-[#111] sm:h-[clamp(205px,25vw,340px)]">
            <div className="absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 group-hover:scale-[1.045]">
              {chapter.href === "/development" ? (
                <div className="grid h-full place-items-center bg-[repeating-linear-gradient(0deg,#111_0px,#111_3px,#171717_4px,#171717_5px)] px-3">
                  <pre className="font-mono text-[clamp(10px,1.07vw,14px)] leading-[1.75] text-[#ddd]">
                    <span className="text-[#929292]">
                      {"// Things worth making."}
                    </span>
                    {"\n"}
                    {code}
                    {"\n"}
                    <span className="text-neutral-400">_</span>
                  </pre>
                </div>
              ) : (
                <Photo
                  name={chapter.href === "/whisky" ? "whisky" : "kyoto"}
                  sizes="(max-width: 639px) 90vw, 31vw"
                  preload
                />
              )}
            </div>
          </div>
          <div className="flex items-end justify-between gap-2 border-b border-rule py-[15px] sm:pt-[18px]">
            <div>
              <h2 className="font-serif text-[clamp(24px,3vw,36px)] leading-[1.05] tracking-[-.045em]">
                {chapter.title}
              </h2>
              <p className="mt-2 text-[13px] text-muted">
                {chapter.description}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full border border-[#b8b8b3] text-xl leading-none transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-paper"
            >
              +
            </span>
          </div>
        </SceneLink>
      ))}
    </div>
  </section>
);
