import { notFound } from "next/navigation";

import { GalleryRoute } from "@/components/article/GalleryRoute";
import { getGalleryBySlug } from "@/lib/galleries";
import { buildMetadata, galleryAlternates } from "@/lib/seo";

export const dynamicParams = false;

const gallery = getGalleryBySlug("nurse");

export function generateStaticParams() {
  return gallery?.items.slice(1).map(item => ({ slide: String(item.number) })) ?? [];
}

type Props = { params: Promise<{ slide: string }> };

export async function generateMetadata({ params }: Props) {
  const { slide } = await params;
  const item = gallery?.items[Number(slide) - 1];
  if (!item) return {};
  return {
    ...buildMetadata({
      title: item.title,
      description: item.paragraphs[0],
      path: `/nurse/slide/${slide}`,
      alternates: galleryAlternates("nurse"),
    }),
    robots: { index: false, follow: true },
  };
}

export default async function NurseSlidePage({ params }: Props) {
  const { slide } = await params;
  const number = Number(slide);
  if (!gallery || !/^\d+$/.test(slide) || number < 2 || number > gallery.items.length) notFound();
  return <GalleryRoute gallery={gallery} slide={number} />;
}
