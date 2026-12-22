"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { Photo } from "@/components/photo";
import { highQuality, motionEnabled } from "@/config/motion";
import type { Book } from "@/domains/motion/book";
import { clamp } from "@/domains/motion/timeline";
import { useSceneTransition } from "@/domains/motion/transition-context";
import { ageAndStrength, type Whisky } from "./whisky-data";
import { WhiskyTools } from "./whisky-tools";

type BookMode = "pending" | "book" | "html";

const TastingNotes = ({ whisky, mode }: { whisky: Whisky; mode: BookMode }) => (
  <article
    className={
      mode === "book"
        ? "sr-only"
        : `${mode === "pending" ? "[@media(scripting:enabled)]:sr-only" : ""} grid min-h-[320px] wrap-anywhere overflow-hidden border-[6px] border-[#202020] bg-[#f4f3ef] text-ink shadow-xl md:grid-cols-2`
    }
  >
    <div className="flex flex-col justify-center p-6 sm:p-[10%]">
      <p className="text-center font-serif text-xs tracking-widest">
        {whisky.label}
      </p>
      <h2 className="mt-2 text-center font-serif text-[clamp(27px,3.1vw,45px)]">
        {whisky.name}
      </h2>
      <p className="mt-1 mb-5 text-center font-mono text-[11px] tracking-wider text-muted">
        TASTING NOTES
      </p>
      <dl className="grid grid-cols-[65px_1fr] gap-y-3 text-sm">
        <dt className="font-mono text-[11px] uppercase text-muted">Nose</dt>
        <dd>{whisky.nose}</dd>
        <dt className="font-mono text-[11px] uppercase text-muted">Palate</dt>
        <dd>{whisky.palate}</dd>
        <dt className="font-mono text-[11px] uppercase text-muted">Finish</dt>
        <dd>{whisky.finish}</dd>
        <dt className="font-mono text-[11px] uppercase text-muted">Style</dt>
        <dd>{whisky.style}</dd>
        <dt className="font-mono text-[11px] text-muted">AGE · ABV</dt>
        <dd>{ageAndStrength(whisky)}</dd>
      </dl>
    </div>
    {mode !== "book" && (
      <div className="relative min-h-[320px] border-t border-rule md:border-t-0 md:border-l">
        <Photo name="whisky" sizes="(max-width: 767px) 90vw, 45vw" />
      </div>
    )}
  </article>
);

type Gesture = {
  x: number;
  direction: number;
  initial: number;
  progress: number;
  pointer: number;
};

const edgePreview = 0.065;

export const WhiskyScene = ({ whiskies }: { whiskies: Whisky[] }) => {
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<BookMode>("pending");
  const [busy, setBusy] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<Book>(null);
  const entrance = useRef<Promise<void>>(null);
  const action = useRef<AbortController>(null);
  const gesture = useRef<Gesture>(null);
  const preview = useRef(0);
  const loading = mode === "pending";
  const { registerExit } = useSceneTransition();

  useEffect(() => {
    if (
      !motionEnabled() ||
      !highQuality() ||
      !canvas.current ||
      !stage.current
    ) {
      setMode("html");
      return;
    }
    const bounds = stage.current;
    const target = canvas.current;
    const abort = new AbortController();
    const contextLost = (event: Event) => {
      event.preventDefault();
      abort.abort();
      action.current?.abort();
      model.current = null;
      setMode("html");
      setBusy(false);
    };
    target.addEventListener("webglcontextlost", contextLost);
    let book: Book | undefined;
    entrance.current = (async () => {
      try {
        const { createBook } = await import("@/domains/motion/book");
        book = await createBook(target, bounds, abort.signal, whiskies);
        if (abort.signal.aborted) return;
        model.current = book;
        setMode("book");
        setBusy(true);
        await book.enter(abort.signal);
      } catch {
        if (abort.signal.aborted) return;
        model.current = null;
        setMode("html");
      } finally {
        if (!abort.signal.aborted) {
          entrance.current = null;
          setBusy(false);
        }
      }
    })();
    return () => {
      target.removeEventListener("webglcontextlost", contextLost);
      abort.abort();
      action.current?.abort();
      model.current = null;
      book?.dispose();
    };
  }, [whiskies]);

  useEffect(
    () =>
      registerExit(async (signal, overlap) => {
        await entrance.current;
        signal.throwIfAborted();
        if (!model.current) return;
        action.current?.abort();
        gesture.current = null;
        setBusy(true);
        try {
          await model.current.exit(signal, overlap);
        } catch (error) {
          if (signal.aborted) {
            model.current?.show(page);
            setBusy(false);
          }
          throw error;
        }
      }),
    [page, registerExit],
  );

  const turn = async (target: number, from = 0, finish = true) => {
    if (
      target < 0 ||
      target >= whiskies.length ||
      target === page ||
      action.current ||
      busy ||
      loading
    )
      return;
    if (!model.current) {
      if (finish) setPage(target);
      return;
    }
    preview.current = 0;
    const abort = new AbortController();
    action.current = abort;
    setBusy(true);
    try {
      await model.current.turn(target, from, finish, abort.signal);
      if (finish) setPage(target);
    } catch {
      if (!abort.signal.aborted) model.current?.show(page);
    } finally {
      action.current = null;
      if (!abort.signal.aborted) setBusy(false);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        busy ||
        loading ||
        document.querySelector("dialog[open]") ||
        event.target instanceof HTMLInputElement ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        void turn(page + (event.key === "ArrowRight" ? 1 : -1));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy || event.button !== 0 || gesture.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const direction = event.clientX - rect.left >= rect.width / 2 ? 1 : -1;
    const initial = direction === preview.current ? edgePreview : 0;
    preview.current = 0;
    gesture.current = {
      x: event.clientX,
      direction,
      initial,
      progress: initial,
      pointer: event.pointerId,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy || loading) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const active = gesture.current;
    if (!active) {
      if (event.pointerType !== "mouse" || !model.current) return;
      const edge = (event.clientX - rect.left) / rect.width;
      const direction = edge > 0.87 ? 1 : edge < 0.13 ? -1 : 0;
      const next = whiskies[page + direction] ? direction : 0;
      if (preview.current === next) return;
      preview.current = next;
      if (next) model.current.drag(page + next, edgePreview, 0.6);
      else model.current.show(page);
      return;
    }
    if (event.pointerId !== active.pointer) return;
    const delta = active.x - event.clientX;
    if (Math.abs(delta) < 5 && active.progress === active.initial) return;
    if (event.pointerType === "touch" && Math.abs(delta) > 10)
      active.direction = Math.sign(delta);
    active.progress = clamp(
      active.initial + (delta * active.direction - 5) / (rect.width * 0.46),
    );
    if (!whiskies[page + active.direction]) {
      model.current?.show(page);
      return;
    }
    model.current?.drag(page + active.direction, active.progress, 0.6);
  };

  const pointerEnd = (
    event: PointerEvent<HTMLButtonElement>,
    canceled: boolean,
  ) => {
    const active = gesture.current;
    if (!active || event.pointerId !== active.pointer) return;
    gesture.current = null;
    const distance = Math.abs(event.clientX - active.x);
    const committed = !canceled && (distance < 9 || active.progress > 0.18);
    void turn(page + active.direction, active.progress, committed);
  };

  const whisky = whiskies[page];
  return (
    <section
      aria-labelledby="whisky-title"
      className="relative flex flex-1 flex-col bg-[#343433] px-5 py-5 text-paper sm:px-[4vw]"
    >
      <WhiskyTools
        whiskies={whiskies}
        slug={whisky.slug}
        disabled={busy || loading}
        onSelect={(index) => void turn(index)}
      />
      <canvas
        ref={canvas}
        inert
        className="pointer-events-none absolute inset-0 size-full"
        hidden={mode === "html"}
      />
      <div
        ref={stage}
        className="relative my-3 flex min-h-52 flex-1 flex-col [container-type:inline-size]"
      >
        <TastingNotes whisky={whisky} mode={mode} />
        <span aria-live="polite" className="sr-only">
          {whisky.name}
        </span>
        <button
          type="button"
          aria-label="책 페이지 넘기기"
          disabled={busy || loading || whiskies.length < 2}
          className={`absolute inset-0 touch-pan-y focus-visible:outline-offset-0 ${mode === "book" ? "m-auto aspect-[1.75] h-[min(94%,54cqw)]" : ""}`}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={(event) => pointerEnd(event, false)}
          onPointerCancel={(event) => pointerEnd(event, true)}
          onPointerLeave={() => {
            if (!gesture.current && !busy && preview.current) {
              preview.current = 0;
              model.current?.show(page);
            }
          }}
          onClick={(event) => {
            if (event.detail === 0)
              void turn(page + (page === whiskies.length - 1 ? -1 : 1));
          }}
        />
      </div>
    </section>
  );
};
