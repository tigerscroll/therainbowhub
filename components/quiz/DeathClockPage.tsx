import { SiteShell } from "@/components/SiteShell";
import { getDeathClockEdition } from "@/lib/deathClockCopy";
import { deathClockLocales, deathClockLocalePaths, getDeathClockPath, type DeathClockLocale } from "@/lib/deathClockRoutes";
import { getTranslations } from "@/lib/i18n";
import { intelligenceEditions } from "@/lib/intelligenceLocales";
import { intelligenceGameCopy } from "@/lib/intelligenceGameCopy";
import { buildMetadata, deathClockAlternates } from "@/lib/seo";
import { DeathClockExperience } from "./DeathClockExperience";
import styles from "./IntelligenceExperience.module.css";

export function deathClockMetadata(locale: DeathClockLocale) {
  const { title, description } = getDeathClockEdition(locale).copy;
  return buildMetadata({title, description, locale, path: getDeathClockPath(locale), alternates: deathClockAlternates(locale)});
}

export function DeathClockPage({ locale }: { locale: DeathClockLocale }) {
  const translations = getTranslations(locale);
  const edition = getDeathClockEdition(locale);
  const { guide } = edition.copy;
  const { start, adNote, adUnavailable, adClosed, question, questionProgress, finalResults } = intelligenceEditions[locale].copy;
  return (
    <SiteShell availableLocales={[...deathClockLocales]} localePaths={deathClockLocalePaths}
      currentPath={getDeathClockPath(locale)} locale={locale} translations={translations}>
      <DeathClockExperience edition={edition} locale={locale} controls={{
        start, adNote, adUnavailable, adClosed, question, questionProgress, finalResults,
        replay: intelligenceGameCopy[locale].replay, loadingLabel: translations.ad.loading,
      }} />
      <section aria-labelledby="years-guide-heading" className={styles.guide} data-theme="death-clock" data-years-guide>
        <div>
          <h2 id="years-guide-heading">{guide.title}</h2>
          <h3>{guide.howHeading}</h3>
          <p>{guide.how}</p>
          <h3>{guide.resultHeading}</h3>
          <p>{guide.result}</p>
        </div>
      </section>
    </SiteShell>
  );
}
