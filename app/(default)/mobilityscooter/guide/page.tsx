import { SiteShell } from "@/components/SiteShell";
import { getGalleryBySlug } from "@/lib/galleries";
import { getTranslations } from "@/lib/i18n";
import { scooterGuidePath, scooterLandingPath } from "@/lib/mobilityScooterEntry";
import { buildMetadata } from "@/lib/seo";
import styles from "./page.module.css";

const guide = getGalleryBySlug("mobilityscooter", "en")!;

export const metadata = {
  ...buildMetadata({title: "Mobility Scooter Funding Guide", description: guide.metadata.description, path: scooterGuidePath, alternates: {canonical: scooterGuidePath}}),
  robots: {index: false, follow: true},
};

export default function MobilityScooterFundingGuide() {
  return (
    <SiteShell currentPath={scooterGuidePath} availableLocales={["en"]} locale="en" translations={getTranslations("en")}>
      <article className={styles.guide} data-mobility-scooter-guide>
        <h1>Mobility Scooter Funding Guide</h1>
        <p className={styles.intro}>Where to check for help in the UK, Australia, Canada and the US. Funding and eligibility vary, and no route guarantees a free scooter.</p>
        {guide.items.map(item => (
          <section key={item.id} aria-labelledby={`scooter-${item.id}`}>
            <h2 id={`scooter-${item.id}`}>{item.title}</h2>
            {item.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {item.steps && <ol>{item.steps.map(step => <li key={step.title}><strong>{step.title}</strong> {step.text}</li>)}</ol>}
          </section>
        ))}
        {guide.gallery.sources && <section>
          <h2>{guide.gallery.sources.title}</h2>
          <ul>
            {guide.gallery.sources.links.map(source => (
              <li key={source.url}><a href={source.url} data-google-interstitial="false">{source.title}</a></li>
            ))}
          </ul>
        </section>}
        <a href={scooterLandingPath} data-google-interstitial="false">Back to Mobility Scooter Funding</a>
      </article>
    </SiteShell>
  );
}
