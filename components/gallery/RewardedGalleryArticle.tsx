import type { GalleryManifest } from "@/lib/galleries";
import { RewardedArticleContinue } from "./RewardedArticleContinue";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedGalleryArticle({ gallery, loadingLabel }: { gallery: GalleryManifest; loadingLabel: string }) {
  const [intro, ...rest] = gallery.items;
  const sources = gallery.gallery.sources;
  const stepSections = rest.filter(item => item.steps);

  return (
    <RewardedArticleContinue
      articleId={`${gallery.slug}-article`}
      loadingLabel={loadingLabel}
      popup={gallery.landing.rewardedPopup}
      landingStyle={gallery.slug === "lifehacks" ? "nurse" : gallery.slug === "mobilityscooter" ? "intelligence" : undefined}
      entryRewardTotal={gallery.slug === "mobilityscooter" && gallery.locale === "en" ? 3 : undefined}
      followUp={gallery.slug === "photo" ? "photo" : undefined}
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
        {stepSections.length > 0 && (
          <nav aria-label="In this guide" className={styles.contents}>
            <ul>
              {stepSections.map(item => (
                <li key={item.id}><a href={"#" + item.id} data-google-interstitial="false">{item.title}</a></li>
              ))}
              {sources?.visible && <li><a href={"#" + gallery.slug + "-sources"} data-google-interstitial="false">{sources.title}</a></li>}
            </ul>
          </nav>
        )}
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
            {item.steps && (
              <ol className={styles.steps}>
                {item.steps.map(step => (
                  <li key={step.title}><strong>{step.title}</strong> {step.text}</li>
                ))}
              </ol>
            )}
          </section>
        ))}
        {sources?.visible && (
          <section className={styles.section} id={gallery.slug + "-sources"}>
            <h2 className={styles.heading}>{sources.title}</h2>
            <ul className={styles.sources}>
              {sources.links.map(link => (
                <li key={link.url}><a href={link.url} data-google-interstitial="false">{link.title}</a></li>
              ))}
            </ul>
          </section>
        )}
    </RewardedArticleContinue>
  );
}
