import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chapters } from "@/config/journal";
import { ArticleContent } from "@/domains/post/article-content";
import { findPost } from "@/domains/post/posts";

type Props = { params: Promise<{ category: string; slug: string }> };

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { category, slug } = await params;
  const post = await findPost(category, slug);
  return { title: post?.title, description: post?.summary };
};

export default async function Page({ params }: Props) {
  const { category, slug } = await params;
  const post = await findPost(category, slug);
  if (!post) notFound();
  const Body = post.load ? (await post.load()).default : null;
  const back = chapters.find(({ href }) => href === `/${category}`);

  return (
    <article className="mx-auto w-full max-w-3xl wrap-anywhere px-5 py-12 sm:px-10 sm:py-20">
      <Link
        href={`/${category}`}
        className="mb-10 inline-block font-mono text-sm underline underline-offset-4"
      >
        ← {back?.title}
      </Link>
      <ArticleContent post={post}>
        {Body && (
          <div className="space-y-4 leading-loose">
            <Body />
          </div>
        )}
      </ArticleContent>
    </article>
  );
}
