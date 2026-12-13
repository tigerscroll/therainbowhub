import { Fragment } from "react";
import type { GalleryManifest } from "@/lib/galleries";
import { LazyArticleDisplayAd } from "./LazyArticleDisplayAd";
import { RewardedArticleBonus } from "./RewardedArticleBonus";
import styles from "./RewardedGalleryArticle.module.css";

export function DisplayGalleryArticle({ gallery }: { gallery: GalleryManifest }) {
  const sources = gallery.gallery.sources;
  const heroImage = gallery.items[0].image;

  return (
    <article className={styles.gallery} data-display-gallery>
      <header className={styles.hero} data-gallery-hero>
        <h1 className={styles.title}>{gallery.landing.title}</h1>
        {heroImage && <img alt={heroImage.alt} className={styles.image} decoding="async" fetchPriority="high"
          height={heroImage.height} src={heroImage.src} width={heroImage.width} />}
      </header>
      <div className={styles.body} id={`${gallery.slug}-article`} data-gallery-body>
        {gallery.items.map((item, index) => (
          <Fragment key={item.id}>
            <section className={styles.section} id={item.id}>
              {(index > 0 || item.title !== gallery.landing.title) && <h2 className={styles.heading}>{item.title}</h2>}
              {index > 0 && item.image && <img
                alt={item.image.alt}
                className={styles.image}
                decoding="async"
                height={item.image.height}
                loading="lazy"
                src={item.image.src}
                width={item.image.width}
              />}
              {item.paragraphs.map((paragraph, i) => <p key={i} className={styles.copy}>{paragraph}</p>)}
            </section>
            {index === 0 && gallery.slug === "nurse" && (
              <RewardedArticleBonus>
                <h2>A family visit checklist</h2>
                <ul>
                  <li>Agree on who can visit and when, so family members aren’t trying to coordinate at the last minute.</li>
                  <li>Bring something familiar if they’d like it: a favourite photo, a handwritten card, or music they chose.</li>
                  <li>Ask one person to handle family updates, and share only what the person or their family is comfortable sharing.</li>
                </ul>
              </RewardedArticleBonus>
            )}
            {index % 7 === 0 && index < gallery.items.length - 1 && <LazyArticleDisplayAd placement={`${gallery.slug}-${item.number}`} />}
          </Fragment>
        ))}
        {sources?.visible && (
          <section className={styles.section} id={`${gallery.slug}-sources`}>
            <h2 className={styles.heading}>{sources.title}</h2>
            <ul className={styles.sources}>
              {sources.links.map(link => <li key={link.url}><a href={link.url} data-google-interstitial="false">{link.title}</a></li>)}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
