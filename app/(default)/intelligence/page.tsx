import { IntelligenceExperience } from "@/components/quiz/IntelligenceExperience";
import { IntelligenceGuide } from "@/components/quiz/IntelligenceGuide";
import { SiteShell } from "@/components/SiteShell";
import { getDefaultLocale, getTranslations } from "@/lib/i18n";
import { careerIntelligenceCopy, careerIntelligenceQuestions, englishCareerResultCopy } from "@/lib/intelligenceCareer";
import { intelligenceLocalePaths, intelligenceLocales } from "@/lib/intelligenceRoutes";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { buildMetadata, intelligenceAlternates } from "@/lib/seo";

export const metadata = buildMetadata({
  title: careerIntelligenceCopy.title,
  description: careerIntelligenceCopy.description,
  path: intelligenceTest.path,
  alternates: intelligenceAlternates("en"),
});

export default function IntelligenceTestPage() {
  const locale = getDefaultLocale();
  const translations = getTranslations(locale);

  return (
    <SiteShell availableLocales={[...intelligenceLocales]} localePaths={intelligenceLocalePaths} currentPath={intelligenceTest.path} locale={locale} translations={translations}>
      <IntelligenceExperience copy={careerIntelligenceCopy} questions={careerIntelligenceQuestions}
        loadingLabel={translations.ad.loading} locale="en" career={englishCareerResultCopy} />
      <IntelligenceGuide locale="en" />
    </SiteShell>
  );
}
