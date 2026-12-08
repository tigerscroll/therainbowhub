import { NurseSlidePresage } from "@/components/ConsentGatedAdTags";
import type { GalleryManifest } from "@/lib/galleries";
import { SlideNavigation } from "./SlideNavigation";
import styles from "./SlideGallery.module.css";

export function SlideGallery({ gallery, path, slide }: { gallery: GalleryManifest; path: string; slide: number }) {
  const item = gallery.items[slide - 1];
  const atEnd = slide === gallery.items.length;
  const nextImage = gallery.items[slide]?.image?.src;

  const arrow = (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  );
  const actionLabel = atEnd ? gallery.gallery.restartLabel : gallery.gallery.nextLabel;
  const image = item.image && (
    <img alt={item.image.alt} className={styles.image} decoding="sync" fetchPriority="high"
      height={item.image.height} src={item.image.src} width={item.image.width} />
  );

  return (
    <article aria-label={`Slide ${slide} of ${gallery.items.length}`} className={styles.gallery} data-slide-gallery={slide}>
      {nextImage && <link as="image" fetchPriority="low" href={nextImage} rel="preload" />}
      <h1 className={styles.title}>{item.title}</h1>
      {image}
      {image && gallery.slug === "nurse"
        ? <NurseSlidePresage className={styles.copy}>{item.paragraphs[0]}</NurseSlidePresage>
        : <p className={styles.copy}>{item.paragraphs[0]}</p>}
      <SlideNavigation className={styles.next} eligible={!atEnd} galleryPath={path} slide={slide} slideCount={gallery.items.length}>
        {actionLabel}{!atEnd && arrow}
      </SlideNavigation>
    </article>
  );
}
