import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { storageEnabled } from "./storage";

const key = process.env.UNFOLD_WRITER_KEY?.trim();
export const configured = Boolean(storageEnabled && key && key.length >= 32);
const name = "unfold-writer";
const lifetime = 7 * 24 * 60 * 60;
const equals = (a: string, b: string) => {
  const left = Buffer.from(a),
    right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};
const sign = (expires: string) =>
  createHmac("sha256", key ?? "")
    .update(`unfold:${expires}`)
    .digest("base64url");

export const isWriter = async () => {
  if (!configured) return false;
  const value = (await cookies()).get(name)?.value;
  if (!value) return false;
  const [expires, signature] = value.split(".");
  return Boolean(
    signature &&
      Number(expires) > Date.now() &&
      equals(signature, sign(expires)),
  );
};

export const startSession = async (input: string) => {
  if (!configured || !key || !equals(key, input.trim())) return false;
  const expires = String(Date.now() + lifetime * 1000);
  (await cookies()).set(name, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: lifetime,
  });
  return true;
};
export const endSession = async () => {
  (await cookies()).delete(name);
};
