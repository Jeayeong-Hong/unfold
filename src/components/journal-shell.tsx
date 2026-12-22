"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type MouseEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { chapters } from "@/config/journal";
import { motionEnabled } from "@/config/motion";
import { paint } from "@/domains/motion/timeline";
import {
  type ExitScene,
  TransitionContext,
  useSceneTransition,
} from "@/domains/motion/transition-context";
import { JournalDialog } from "./journal-dialog";

type Phase =
  | "idle"
  | "preparing"
  | "exiting"
  | "transitioning"
  | "entering"
  | "completed";
type PendingRoute = { href: string; finish: () => void };

export const SceneLink = ({
  href,
  children,
  className,
  current,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  current?: "page" | "location";
}) => {
  const { navigate, preload } = useSceneTransition();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    navigate(href);
  };

  return (
    <Link
      href={href}
      aria-current={current}
      className={className}
      onClick={onClick}
      onPointerEnter={() => preload(href)}
      onFocus={() => preload(href)}
    >
      {children}
    </Link>
  );
};

export const JournalShell = ({
  children,
  rainPreview,
  writing,
}: {
  writing: boolean;
  children: ReactNode;
  rainPreview: ReactNode;
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const aircraftCanvas = useRef<HTMLCanvasElement>(null);
  const mask = useRef<SVGMaskElement>(null);
  const exitScene = useRef<ExitScene>(null);
  const running = useRef<AbortController>(null);
  const pending = useRef<PendingRoute>(null);
  const actualPath = useRef(pathname);
  const [phase, setPhase] = useState<Phase>("idle");
  const [rain, setRain] = useState(false);
  const [flying, setFlying] = useState(false);
  const clipId = useId().replaceAll(":", "");

  useLayoutEffect(() => {
    actualPath.current = pathname;
    if (pending.current?.href === pathname) pending.current.finish();
  }, [pathname]);

  useLayoutEffect(() => {
    const cancel = () => running.current?.abort();
    window.addEventListener("popstate", cancel);
    return () => {
      window.removeEventListener("popstate", cancel);
      cancel();
    };
  }, []);

  const preload = async (href: string) => {
    router.prefetch(href);
    if (!motionEnabled()) return;
    if (href === "/travel" && href !== pathname) {
      try {
        const { preloadAircraft } = await import("@/domains/motion/aircraft");
        if (!running.current && aircraftCanvas.current)
          preloadAircraft(aircraftCanvas.current);
      } catch {
        // A missing WebGL context must not prevent normal navigation.
      }
    }
    if (href === "/whisky") {
      void import("@/domains/motion/book")
        .then(({ preloadBook }) => preloadBook())
        .catch(() => {});
    }
  };

  const registerExit = (exit: ExitScene) => {
    exitScene.current = exit;
    return () => {
      if (exitScene.current === exit) exitScene.current = null;
    };
  };

  const navigate = async (href: string) => {
    dialog.current?.close();
    if (running.current || href === pathname) return;
    if (!motionEnabled()) {
      router.push(href);
      return;
    }
    const transaction = new AbortController();
    const { signal } = transaction;
    running.current = transaction;
    setPhase("preparing");

    const reveal = async () => {
      if (actualPath.current === href) return;
      signal.throwIfAborted();
      if (pending.current) return;
      await new Promise<void>((resolve, reject) => {
        const abort = () => {
          pending.current = null;
          reject(signal.reason);
        };
        signal.addEventListener("abort", abort, { once: true });
        pending.current = {
          href,
          finish: () => {
            pending.current = null;
            signal.removeEventListener("abort", abort);
            resolve();
          },
        };
        router.push(href);
      });
      const illustrations = document.querySelectorAll<HTMLImageElement>(
        "#journal [data-scene-image]",
      );
      await Promise.allSettled(
        Array.from(illustrations, (image) => image.decode()),
      );
      await paint();
    };

    try {
      const effect =
        href === "/development" ? import("@/domains/motion/binary-rain") : null;
      const flight =
        href === "/travel" ? import("@/domains/motion/aircraft") : null;
      if (exitScene.current && !flight) {
        setPhase("exiting");
        await exitScene.current(signal, Boolean(effect));
      }
      signal.throwIfAborted();
      setPhase("transitioning");
      if (effect && canvas.current && mask.current) {
        const { playBinaryRain } = await effect;
        setRain(true);
        await paint();
        await playBinaryRain({
          canvas: canvas.current,
          mask: mask.current,
          light: !pathname.startsWith("/development"),
          signal,
          reveal,
        });
      } else if (flight && aircraftCanvas.current) {
        const { playAircraft } = await flight;
        setFlying(true);
        await paint();
        // Let the book close under the incoming clouds.
        signal.throwIfAborted();
        const closing = exitScene.current?.(signal, true).catch(() => {});
        await playAircraft({
          canvas: aircraftCanvas.current,
          signal,
          reveal: async () => {
            await closing;
            await reveal();
          },
        });
      } else {
        await reveal();
      }
      setPhase("entering");
      await paint();
      setPhase("completed");
    } catch {
      if (!signal.aborted && actualPath.current !== href) router.push(href);
    } finally {
      setRain(false);
      setFlying(false);
      setPhase("idle");
      running.current = null;
    }
  };

  return (
    <TransitionContext.Provider value={{ navigate, preload, registerExit }}>
      <a
        href="#journal"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3"
      >
        본문으로 이동
      </a>
      <header className="relative z-20 flex min-h-[94px] flex-wrap items-center justify-between gap-x-4 bg-paper px-5 pt-3 ring-1 ring-rule sm:min-h-[76px] sm:flex-nowrap sm:gap-6 sm:px-[5vw] sm:pt-0">
        <SceneLink
          href="/"
          className="text-xl font-extrabold tracking-[-.08em]"
        >
          unfold
        </SceneLink>
        <nav
          aria-label="카테고리"
          className="order-last flex h-11 w-full items-center justify-between gap-3 sm:order-none sm:h-auto sm:w-auto sm:justify-center sm:gap-7 lg:gap-8"
        >
          {chapters.map((chapter) => {
            const selected =
              pathname === chapter.href ||
              (chapter.href !== "/" && pathname.startsWith(`${chapter.href}/`));
            return (
              <SceneLink
                key={chapter.href}
                href={chapter.href}
                current={selected ? "page" : undefined}
                className={
                  selected
                    ? "border-b border-ink py-1.5 text-[13px] font-semibold sm:text-sm"
                    : "border-b border-transparent py-1.5 text-[13px] text-muted hover:text-ink sm:text-sm"
                }
              >
                {chapter.title}
              </SceneLink>
            );
          })}
        </nav>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          className="border-b border-ink py-1.5 font-mono text-xs"
        >
          Index <span aria-hidden="true">＋</span>
        </button>
      </header>
      <main id="journal" className="flex flex-1 flex-col" tabIndex={-1}>
        {children}
      </main>
      <footer className="relative z-10 flex h-[50px] shrink-0 items-center justify-between border-t border-rule bg-paper px-5 font-mono text-[11px] text-muted sm:px-[5vw]">
        <span>© unfold 2026</span>
        <div className="flex items-center gap-5">
          {writing && pathname !== "/write" && (
            <Link href="/write" prefetch={false} className="hover:underline">
              글 관리
            </Link>
          )}
          <Link className="hover:underline" href="/archive">
            Archive
          </Link>
        </div>
      </footer>
      <JournalDialog dialog={dialog} id="journal-index" title="Index">
        <ul>
          {chapters.map((chapter) => (
            <li key={chapter.href} className="border-b border-rule">
              <SceneLink
                className="flex items-center justify-between gap-4 py-4 hover:underline"
                href={chapter.href}
              >
                {chapter.title}
                <span className="font-mono text-[11px] text-muted">OPEN</span>
              </SceneLink>
            </li>
          ))}
        </ul>
      </JournalDialog>
      <div
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        aria-hidden="true"
        data-transition-phase={phase}
      >
        <svg className="absolute size-0" aria-hidden="true">
          <defs>
            <linearGradient id="journal-rain-edge" x2="0" y2="1">
              <stop offset=".84" stopColor="white" />
              <stop offset="1" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask
              ref={mask}
              id={clipId}
              x="0"
              y="0"
              width="1"
              height="1"
              maskContentUnits="objectBoundingBox"
            />
          </defs>
        </svg>
        {rain && (
          <div
            inert
            className="absolute inset-x-0 top-[94px] bottom-[50px] overflow-hidden sm:top-[76px]"
            style={{ maskImage: `url(#${clipId})` }}
          >
            {rainPreview}
          </div>
        )}
        <canvas
          ref={canvas}
          className={rain ? "absolute inset-0 size-full" : "hidden"}
        />
        <canvas
          ref={aircraftCanvas}
          className={flying ? "absolute inset-0 size-full grayscale" : "hidden"}
        />
      </div>
    </TransitionContext.Provider>
  );
};
