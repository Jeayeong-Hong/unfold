import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { chapters } from "@/config/journal";
import { DevelopmentScene } from "@/domains/journal/development";
import { TravelScene } from "@/domains/journal/travel";
import { WhiskyScene } from "@/domains/journal/whisky-scene";

const scenes = {
  development: DevelopmentScene,
  whisky: WhiskyScene,
  travel: TravelScene,
};
type Props = { params: Promise<{ category: string }> };

export const generateStaticParams = () =>
  Object.keys(scenes).map((category) => ({ category }));
export const dynamicParams = false;

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { category } = await params;
  const chapter = chapters.find(({ href }) => href === `/${category}`);
  return { title: chapter?.title, description: chapter?.description };
};

export default async function Page({ params }: Props) {
  const { category } = await params;
  if (!Object.hasOwn(scenes, category)) notFound();
  const Scene = scenes[category as keyof typeof scenes];
  return <Scene />;
}
