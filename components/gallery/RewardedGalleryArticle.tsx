import type { GalleryManifest } from "@/lib/galleries";
import { ArticleLandingGuide } from "./ArticleLandingGuide";
import { RewardedArticleContinue } from "./RewardedArticleContinue";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedGalleryArticle({ gallery, loadingLabel }: { gallery: GalleryManifest; loadingLabel: string }) {
  const [intro, ...rest] = gallery.items;
  const sources = gallery.gallery.sources;
  const english = gallery.locale === "en";
  const beaches = english && gallery.slug === "beaches";
  const scooter = english && gallery.slug === "mobilityscooter";
  const nurse = english && gallery.slug === "nurse";
  const photo = gallery.slug === "photo";
  const cat = gallery.slug === "cat";
  const landingGuideTopic = nurse ? "nurse" : beaches ? "beaches" : scooter ? "mobility-scooter" : cat ? "cat" : undefined;
  const contents = beaches ? [
    {id: "adult-only-beaches-04", label: "Beach clubs and cabanas"},
    {id: "adult-only-beaches-09", label: "Clothing-optional beaches and etiquette"},
    {id: "adult-only-beaches-18", label: "Ibiza, Mykonos and the Canary Islands"},
    {id: "adult-only-beaches-24", label: "Mexico, the Caribbean and beyond"},
    {id: "adult-only-beaches-33", label: "Beaches in the UK"},
    {id: "adult-only-beaches-35", label: "Private access, prices and day passes"},
    {id: "adult-only-beaches-43", label: "Safety and booking checklist"},
  ] : rest.filter(item => item.steps).map(item => ({id: item.id, label: item.title}));

  return (
    <RewardedArticleContinue
      articleId={`${gallery.slug}-article`}
      loadingLabel={loadingLabel}
      popup={gallery.landing.rewardedPopup}
      landingStyle={beaches ? "beaches" : nurse || photo || cat || gallery.slug === "lifehacks" ? "nurse" : gallery.slug === "mobilityscooter" ? "intelligence" : undefined}
      alwaysShowEntry={nurse}
      entryRewardTotal={beaches || scooter || nurse || photo || cat ? 3 : undefined}
      landingGuide={landingGuideTopic && <ArticleLandingGuide topic={landingGuideTopic} />}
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
        {beaches && gallery.gallery.introduction.map((paragraph, index) => <p key={index} className={styles.copy}>{paragraph}</p>)}
        {!beaches && <section className={styles.section} id={intro.id}>
          {(!nurse || intro.title !== gallery.landing.title) && <h2 className={styles.heading}>{intro.title}</h2>}
          {intro.paragraphs.map((paragraph, index) => <p key={index} className={styles.copy}>{paragraph}</p>)}
        </section>}
        {contents.length > 0 && (
          <nav aria-label="In this guide" className={styles.contents}>
            <ul>
              {contents.map(item => (
                <li key={item.id}><a href={"#" + item.id} data-google-interstitial="false">{item.label}</a></li>
              ))}
              {sources?.visible && <li><a href={"#" + gallery.slug + "-sources"} data-google-interstitial="false">{sources.title}</a></li>}
            </ul>
          </nav>
        )}
        {(beaches ? gallery.items : rest).map(item => (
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
            {item.paragraphs.map((paragraph, index) => <p key={index} className={styles.copy}>{paragraph}</p>)}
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
