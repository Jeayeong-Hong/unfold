"use client";

import Link from "next/link";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { JournalDialog } from "@/components/journal-dialog";
import { Photo } from "@/components/photo";
import { highQuality, motionEnabled } from "@/config/motion";
import type { Book } from "@/domains/motion/book";
import { clamp } from "@/domains/motion/timeline";
import { useSceneTransition } from "@/domains/motion/transition-context";
import { type Whisky, whiskies } from "./whisky-data";

const control =
  "border border-[#81817c] px-3 py-2.5 text-[13px] enabled:hover:bg-paper enabled:hover:text-ink disabled:opacity-45";

const TastingNotes = ({
  whisky,
  isCanvas,
}: {
  whisky: Whisky;
  isCanvas: boolean;
}) => (
  <article
    className={
      isCanvas
        ? "sr-only"
        : "grid min-h-[320px] overflow-hidden border-[6px] border-[#202020] bg-[#f4f3ef] text-ink shadow-xl md:grid-cols-2"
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
        <dd>
          {whisky.age} years · {whisky.abv}%
        </dd>
      </dl>
    </div>
    {!isCanvas && (
      <div className="relative min-h-[320px] border-t border-rule md:border-t-0 md:border-l">
        <Photo name="whisky" sizes="(max-width: 767px) 90vw, 45vw" />
      </div>
    )}
  </article>
);

type Gesture = {
  x: number;
  direction: number;
  progress: number;
  pointer: number;
};

export const WhiskyScene = () => {
  const [page, setPage] = useState(0);
  const [rendered, setRendered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<Book>(null);
  const action = useRef<AbortController>(null);
  const gesture = useRef<Gesture>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { registerExit } = useSceneTransition();

  useEffect(() => {
    if (!motionEnabled() || !highQuality() || !canvas.current) return;
    const target = canvas.current;
    const abort = new AbortController();
    const contextLost = (event: Event) => {
      event.preventDefault();
      abort.abort();
      action.current?.abort();
      model.current = null;
      setRendered(false);
      setBusy(false);
      setLoading(false);
    };
    target.addEventListener("webglcontextlost", contextLost);
    let book: Book | undefined;
    void (async () => {
      setLoading(true);
      try {
        const { createBook } = await import("@/domains/motion/book");
        book = await createBook(target, abort.signal);
        if (abort.signal.aborted) return;
        model.current = book;
        setRendered(true);
        setBusy(true);
        try {
          await book.enter(abort.signal);
        } finally {
          if (!abort.signal.aborted) setBusy(false);
        }
      } catch {
        if (!abort.signal.aborted) setRendered(false);
      } finally {
        if (!abort.signal.aborted) setLoading(false);
      }
    })();
    return () => {
      target.removeEventListener("webglcontextlost", contextLost);
      abort.abort();
      action.current?.abort();
      model.current = null;
      book?.dispose();
    };
  }, []);

  useEffect(
    () =>
      registerExit(async (signal) => {
        if (!model.current || loading) return;
        action.current?.abort();
        gesture.current = null;
        setBusy(true);
        try {
          await model.current.exit(signal);
        } catch (error) {
          if (signal.aborted) {
            model.current?.show(page);
            setBusy(false);
          }
          throw error;
        }
      }),
    [loading, page, registerExit],
  );

  const turn = async (target: number, from = 0, finish = true) => {
    if (
      target < 0 ||
      target >= whiskies.length ||
      target === page ||
      action.current
    )
      return;
    if (!model.current) {
      if (finish) setPage(target);
      return;
    }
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
        dialog.current?.open ||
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
    if (busy || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    gesture.current = {
      x: event.clientX,
      direction: event.clientX - rect.left >= rect.width / 2 ? 1 : -1,
      progress: 0,
      pointer: event.pointerId,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const active = gesture.current;
    if (!active) {
      if (event.pointerType !== "mouse" || !model.current) return;
      const edge = (event.clientX - rect.left) / rect.width;
      if (edge > 0.87 && page < whiskies.length - 1)
        model.current.drag(page + 1, 0.065, 0.67);
      else if (edge < 0.13 && page > 0)
        model.current.drag(page - 1, 0.065, 0.67);
      else model.current.show(page);
      return;
    }
    if (event.pointerId !== active.pointer) return;
    const delta = active.x - event.clientX;
    if (event.pointerType === "touch" && Math.abs(delta) > 10)
      active.direction = Math.sign(delta);
    active.progress = clamp((delta * active.direction) / (rect.width * 0.46));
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
      className="flex flex-1 flex-col bg-[#343433] px-5 pt-5 pb-8 text-paper sm:px-[4vw]"
    >
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-2">
        <h1
          id="whisky-title"
          className="font-serif text-[clamp(29px,3vw,43px)] tracking-tight"
        >
          Tasting Journal
        </h1>
        <p className="font-mono text-[11px] tracking-widest text-[#deded7]">
          THE WHISKY COLLECTION
        </p>
      </div>
      <div className="relative my-3 md:min-h-[min(68dvh,63vw)]">
        <TastingNotes whisky={whisky} isCanvas={rendered} />
        <div
          className={
            rendered
              ? "relative h-[min(69dvh,65vw)] min-h-[385px]"
              : "pointer-events-none absolute inset-0 opacity-0"
          }
          aria-hidden="true"
        >
          <canvas ref={canvas} className="absolute inset-0 size-full" />
        </div>
        <button
          type="button"
          aria-label="책 페이지 넘기기"
          disabled={busy}
          className="absolute inset-0 touch-pan-y focus-visible:outline-offset-0"
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={(event) => pointerEnd(event, false)}
          onPointerCancel={(event) => pointerEnd(event, true)}
          onPointerLeave={() => {
            if (!gesture.current && !busy) model.current?.show(page);
          }}
          onClick={(event) => {
            if (event.detail === 0)
              void turn(page + (page === whiskies.length - 1 ? -1 : 1));
          }}
        />
      </div>
      <div className="mx-auto flex w-full max-w-[1450px] items-center justify-between gap-2">
        <button
          className={control}
          type="button"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
          disabled={busy}
        >
          ≡ 목차
        </button>
        <p className="font-mono text-xs" aria-live="polite">
          {String(page + 1).padStart(2, "0")} /{" "}
          {String(whiskies.length).padStart(2, "0")}
        </p>
        <div className="flex gap-2">
          <button
            className={control}
            type="button"
            aria-label="이전 페이지"
            disabled={page === 0 || busy}
            onClick={() => void turn(page - 1)}
          >
            ‹ 이전
          </button>
          <button
            className={control}
            type="button"
            aria-label="다음 페이지"
            disabled={page === whiskies.length - 1 || busy}
            onClick={() => void turn(page + 1)}
          >
            다음 ›
          </button>
        </div>
      </div>
      <Link
        href={`/whisky/${whisky.slug}`}
        className="mt-4 self-center text-xs underline underline-offset-4"
      >
        {whisky.name} 기록 읽기
      </Link>
      <JournalDialog dialog={dialog} id="tasting-index" title="Tasting index">
        <ol>
          {whiskies.map((item, index) => (
            <li key={item.slug} className="border-b border-rule">
              <button
                type="button"
                className="flex w-full justify-between py-4 text-left hover:underline"
                onClick={() => {
                  dialog.current?.close();
                  void turn(index);
                }}
              >
                {item.name}
                <small className="font-mono text-muted">
                  PAGE {String(index * 2 + 2).padStart(2, "0")}
                </small>
              </button>
            </li>
          ))}
        </ol>
      </JournalDialog>
    </section>
  );
};
