import "server-only";
import { randomUUID } from "node:crypto";
import {
  mkdir,
  open,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { get, put } from "@vercel/blob";
import type { Entry } from "@/domains/post/article";

const pathname = "journal/entries-v1.json";
const local = !process.env.VERCEL && process.env.UNFOLD_LOCAL_JOURNAL;
const remote = process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN;
export const storageEnabled = Boolean(local || remote);

type Snapshot = { entries: Entry[]; etag?: string };
const parse = (json: string): Entry[] => {
  const data = JSON.parse(json);
  if (!Array.isArray(data.entries)) throw new Error("Invalid journal");
  return data.entries;
};

export const readSnapshot = async (): Promise<Snapshot> => {
  if (local) {
    try {
      const json = await readFile(join(local, "entries.json"), "utf8");
      return { entries: parse(json), etag: JSON.parse(json).etag };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return { entries: [] };
      throw error;
    }
  }
  if (!remote) return { entries: [] };
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result) return { entries: [] };
  if (result.statusCode !== 200) throw new Error("Cannot read journal");
  return {
    entries: parse(await new Response(result.stream).text()),
    etag: result.blob.etag,
  };
};

export const writeSnapshot = async ({ entries, etag }: Snapshot) => {
  if (local) {
    await mkdir(local, { recursive: true });
    const lock = join(local, ".writing");
    const handle = await open(lock, "wx");
    try {
      if ((await readSnapshot()).etag !== etag) throw new Error("Conflict");
      const temp = join(local, "entries.tmp");
      await writeFile(
        temp,
        JSON.stringify({ entries, etag: randomUUID() }),
        "utf8",
      );
      await rename(temp, join(local, "entries.json"));
    } finally {
      await handle.close();
      await unlink(lock);
    }
    return;
  }
  if (!remote) throw new Error("No storage");
  await put(pathname, JSON.stringify({ entries }), {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json",
    // The first write must create a new object. Later writes require the exact version read.
    ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
  });
};
