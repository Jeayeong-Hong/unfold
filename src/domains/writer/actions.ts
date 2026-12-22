"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  type Article,
  type Change,
  type Entry,
  moveEntry,
  type TrashChange,
  validateArticle,
} from "@/domains/post/article";
import { isOriginal, mergeEntries, withSource } from "@/domains/post/posts";
import { endSession, isWriter, startSession } from "./auth";
import { readSnapshot, writeSnapshot } from "./storage";

export const login = async (_: string, form: FormData) => {
  if (!(await startSession(String(form.get("key") ?? ""))))
    return "작성자 키를 확인해 주세요.";
  redirect("/write");
};
export const logout = async () => {
  await endSession();
  redirect("/write");
};

type Selection = Pick<Entry, "id" | "revision">[];

export const manageTrash = async (
  selection: Selection,
  change: TrashChange,
) => {
  if (!(await isWriter()))
    return { error: "로그인이 만료됐습니다. 다시 로그인해 주세요." };
  if (
    !Array.isArray(selection) ||
    !selection.length ||
    !["trash", "restore", "purge"].includes(change)
  )
    return { error: "선택한 글과 작업을 확인해 주세요." };
  try {
    const snapshot = await readSnapshot();
    const current = new Map(
      mergeEntries(snapshot.entries).map((item) => [item.id, item]),
    );
    const entries = new Map(snapshot.entries.map((item) => [item.id, item]));
    for (const { id, revision } of selection) {
      const entry = current.get(id);
      if (
        !entry ||
        entry.revision !== revision ||
        entry.deleted !== (change !== "trash")
      )
        return {
          error:
            "선택한 글이 변경되어 작업을 중단했습니다. 새로고침 후 다시 선택해 주세요.",
        };
      current.delete(id);
      if (change === "purge" && !isOriginal(id)) entries.delete(id);
      else entries.set(id, moveEntry(entry, change));
    }
    // Commit the whole selection once, conditional on the version we validated.
    await writeSnapshot({
      entries: Array.from(entries.values()),
      etag: snapshot.etag,
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch {
    return {
      error:
        "처리 결과를 확인할 수 없습니다. 새로고침 후 글 상태를 확인해 주세요.",
    };
  }
};

type Request = {
  id: string;
  revision: number;
  change: Exclude<Change, TrashChange>;
  article: Article;
};
type Result = { entry: Entry } | { error: string };

export const saveEntry = async ({
  id,
  revision,
  change,
  article,
}: Request): Promise<Result> => {
  if (!(await isWriter()))
    return {
      error: "로그인이 만료됐습니다. 새 탭에서 다시 로그인한 뒤 저장하세요.",
    };
  try {
    const snapshot = await readSnapshot();
    const all = mergeEntries(snapshot.entries);
    const before = all.find((e) => e.id === id);
    if ((before?.revision ?? 0) !== revision)
      return {
        error:
          "다른 창에서 변경된 글입니다. 작성 내용을 복사한 뒤 새로고침하세요.",
      };
    if (
      !before &&
      (!/^[a-f0-9-]{36}$/.test(id) || !["draft", "publish"].includes(change))
    )
      return { error: "새 글을 다시 열어 주세요." };
    const entry: Entry = before
      ? { ...before }
      : { id, live: null, draft: null, deleted: false, revision: 0 };
    if (entry.deleted) return { error: "글의 상태를 다시 확인해 주세요." };
    switch (change) {
      case "draft":
      case "publish": {
        let next: Article;
        try {
          const data =
            change === "publish" && !article.slug.trim()
              ? { ...article, slug: `post-${id.slice(0, 8)}` }
              : article;
          next = validateArticle(data, change === "publish");
        } catch (error) {
          return {
            error:
              error instanceof Error
                ? error.message
                : "입력값을 확인해 주세요.",
          };
        }
        if (
          entry.live &&
          (entry.live.slug !== next.slug ||
            entry.live.category !== next.category)
        )
          return {
            error: "공개 중인 글의 주소와 카테고리는 변경할 수 없습니다.",
          };
        if (change === "draft") {
          entry.draft = next;
          break;
        }
        if (
          all.some(
            (other) =>
              other.id !== id &&
              other.live?.category === next.category &&
              other.live.slug === next.slug,
          )
        )
          return {
            error: "같은 주소가 이미 사용 중입니다. 휴지통도 확인해 주세요.",
          };
        entry.live = next;
        entry.draft = null;
        break;
      }
      case "discard":
        if (!entry.live) return { error: "복원할 공개본이 없습니다." };
        entry.draft = null;
        break;
      case "unpublish":
        if (!entry.live || entry.draft)
          return { error: "수정 중인 초안을 먼저 발행하거나 취소해 주세요." };
        entry.draft = (await withSource(entry)).live;
        entry.live = null;
        break;
      default:
        return { error: "알 수 없는 작업입니다." };
    }
    entry.revision++;
    const entries = snapshot.entries.slice();
    const index = entries.findIndex((e) => e.id === id);
    // Only a first publication should move a post ahead of other public posts.
    if (index < 0) entries.unshift(entry);
    else if (change === "publish" && !before?.live) {
      entries.splice(index, 1);
      entries.unshift(entry);
    } else entries[index] = entry;
    await writeSnapshot({ entries, etag: snapshot.etag });
    if (change !== "draft" && change !== "discard")
      revalidatePath("/", "layout");
    return { entry: await withSource(entry) };
  } catch {
    return {
      error: "저장하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.",
    };
  }
};
