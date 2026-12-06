import type { GalleryManifest } from "@/lib/galleries";
import { RewardedArticleContinue } from "./RewardedArticleContinue";
import styles from "./RewardedGalleryArticle.module.css";

export const REWARDED_ARTICLE_BODY_CLASS = "rewarded-article-body";

export function RewardedGalleryArticle({ gallery, loadingLabel }: { gallery: GalleryManifest; loadingLabel: string }) {
  const [intro, ...rest] = gallery.items;

  return (
    <RewardedArticleContinue
      articleClassName={REWARDED_ARTICLE_BODY_CLASS}
      articleId={`${gallery.slug}-article`}
      adNote={gallery.landing.adNote}
      adNoteId={`${gallery.slug}-ad-note`}
      label={gallery.landing.cta}
      loadingLabel={loadingLabel}
      popup={gallery.landing.rewardedPopup}
      title={gallery.landing.title}
      image={intro.image && (
        <img
          alt={intro.image.alt}
          className={styles.image}
          decoding="async"
          fetchPriority="high"
          height={intro.image.height}
          src={intro.image.src}
          width={intro.image.width}
        />
      )}
    >
        <section className={styles.section} id={intro.id}>
          <h2 className={styles.heading}>{intro.title}</h2>
          <p className={styles.copy}>{intro.paragraphs[0]}</p>
        </section>
        {rest.map(item => (
          <section className={styles.section} id={item.id} key={item.id}>
            <h2 className={styles.heading}>{item.title}</h2>
            {item.image && (
              <img
                alt={item.image.alt}
                className={styles.image}
                decoding="async"
                height={item.image.height}
                loading="lazy"
                src={item.image.src}
                width={item.image.width}
              />
            )}
            <p className={styles.copy}>{item.paragraphs[0]}</p>
          </section>
        ))}
    </RewardedArticleContinue>
  );
}
