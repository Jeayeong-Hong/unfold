import type { Metadata } from "next";
import Link from "next/link";
import { SceneLink } from "@/components/journal-shell";
import { chapters } from "@/config/journal";
import { publishedPosts } from "@/domains/post/posts";

export const metadata: Metadata = { title: "Index" };
const categories = ["development", "whisky", "travel"] as const;

export default async function Page() {
  const posts = await publishedPosts();
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-10">
      <h1 className="border-b border-ink pb-6 font-serif text-6xl tracking-tight">
        Index
      </h1>
      {categories.map((category) => (
        <section key={category} className="mt-8">
          <h2 className="font-serif text-3xl">
            <SceneLink href={`/${category}`} className="hover:underline">
              {
                chapters.find((chapter) => chapter.href === `/${category}`)
                  ?.title
              }
            </SceneLink>
          </h2>
          <ul className="mt-3">
            {posts
              .filter((post) => post.category === category)
              .map((post) => (
                <li key={post.slug} className="border-b border-rule">
                  <Link
                    href={`/${category}/${post.slug}`}
                    className="block py-4 wrap-anywhere hover:underline"
                  >
                    {post.title}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
