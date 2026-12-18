import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { chapters } from "@/config/journal";
import { whiskies } from "@/domains/journal/whisky-data";
import { findPost, posts } from "@/domains/post/posts";

type Props = { params: Promise<{ category: string; slug: string }> };

export const generateStaticParams = () =>
  posts.map(({ category, slug }) => ({ category, slug }));
export const dynamicParams = false;

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { category, slug } = await params;
  const post = findPost(category, slug);
  return { title: post?.title, description: post?.summary };
};

export default async function Page({ params }: Props) {
  const { category, slug } = await params;
  const post = findPost(category, slug);
  if (!post) notFound();
  const { default: Body } = await post.load();
  const whisky = whiskies.find((entry) => entry.slug === slug);
  const back = chapters.find(({ href }) => href === `/${category}`);

  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-10 sm:py-20">
      <Link
        href={`/${category}`}
        className="mb-10 inline-block font-mono text-sm underline underline-offset-4"
      >
        ← {back?.title}
      </Link>
      <p className="font-mono text-xs tracking-widest text-muted">
        {post.label}
      </p>
      <h1 className="mt-3 mb-7 font-serif text-5xl leading-tight tracking-tight sm:text-6xl">
        {post.title}
      </h1>
      {post.photo && (
        <div className="relative mb-8 aspect-[3/2]">
          <Photo
            name={post.photo}
            sizes="(max-width: 767px) 90vw, 700px"
            preload
          />
        </div>
      )}
      <div className="space-y-4 leading-loose">
        <Body />
      </div>
      {whisky && (
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-rule pt-6 sm:gap-x-12">
          <dt>Distillery</dt>
          <dd>
            {whisky.distillery} · {whisky.region}
          </dd>
          <dt>Nose</dt>
          <dd>{whisky.nose}</dd>
          <dt>Palate</dt>
          <dd>{whisky.palate}</dd>
          <dt>Finish</dt>
          <dd>{whisky.finish}</dd>
          <dt>Age · ABV</dt>
          <dd>
            {whisky.age} years · {whisky.abv}%
          </dd>
        </dl>
      )}
    </article>
  );
}
