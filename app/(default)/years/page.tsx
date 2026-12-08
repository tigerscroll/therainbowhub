import { DeathClockExperience } from "@/components/quiz/DeathClockExperience";
import { SiteShell } from "@/components/SiteShell";
import { deathClockTest } from "@/lib/deathClockTest";
import { getTranslations } from "@/lib/i18n";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: deathClockTest.title,
  description: deathClockTest.description,
  path: deathClockTest.path,
  alternates: { canonical: absoluteUrl(deathClockTest.path) },
});

export default function DeathClockPage() {
  const translations = getTranslations("en");
  return (
    <SiteShell availableLocales={["en"]} currentPath={deathClockTest.path} locale="en" translations={translations}>
      <DeathClockExperience loadingLabel={translations.ad.loading} />
    </SiteShell>
  );
}
