import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { writerEntries } from "@/domains/post/posts";
import { configured, isWriter } from "@/domains/writer/auth";
import { Writer } from "@/domains/writer/desk";
import { WriterLogin } from "@/domains/writer/login";

export const metadata: Metadata = {
  title: "글 관리",
  robots: { index: false, follow: false },
};

export default async function Page() {
  if (!configured) notFound();
  if (!(await isWriter())) return <WriterLogin />;
  return <Writer initial={await writerEntries()} />;
}
