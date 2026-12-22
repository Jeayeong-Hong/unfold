"use client";

import { useActionState } from "react";
import { login } from "./actions";

export const WriterLogin = () => {
  const [message, action, pending] = useActionState(login, "");
  return (
    <section className="mx-auto my-auto w-full max-w-md px-6 py-20">
      <p className="font-mono text-xs tracking-widest text-muted">
        UNFOLD / WRITER
      </p>
      <h1 className="mt-4 mb-10 font-serif text-6xl tracking-[-.055em]">
        Writing desk.
      </h1>
      <form action={action} className="space-y-4">
        <input
          type="text"
          autoComplete="username"
          name="username"
          className="sr-only"
          readOnly
          value="unfold"
          aria-label="작성자"
        />
        <label className="block text-sm font-semibold">
          작성자 키
          <input
            className="mt-2 block w-full border-b border-ink py-3 text-base font-normal"
            type="password"
            name="key"
            placeholder="작성자 키를 입력하세요"
            required
            autoComplete="current-password"
          />
        </label>
        {message && (
          <p role="alert" className="text-sm">
            {message}
          </p>
        )}
        <button
          className="w-full bg-ink py-3.5 text-sm text-paper hover:bg-neutral-700"
          disabled={pending}
          type="submit"
        >
          {pending ? "확인 중…" : "글 관리 열기 →"}
        </button>
      </form>
    </section>
  );
};
