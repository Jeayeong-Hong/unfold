"use client";

import type { ReactNode, RefObject } from "react";

export const JournalDialog = ({
  dialog,
  id,
  title,
  children,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  id: string;
  title: string;
  children: ReactNode;
}) => (
  <dialog
    ref={dialog}
    aria-labelledby={id}
    className="fixed inset-0 m-auto max-h-[85dvh] w-[min(580px,calc(100%-32px))] overflow-auto border border-ink bg-paper p-6 text-ink sm:p-8"
  >
    <div className="mb-6 flex items-center justify-between border-b border-rule pb-3.5">
      <h2 id={id} className="font-serif text-[26px]">
        {title}
      </h2>
      <form method="dialog">
        <button
          type="submit"
          aria-label="닫기"
          className="size-8 text-2xl leading-none"
        >
          ×
        </button>
      </form>
    </div>
    {children}
  </dialog>
);
