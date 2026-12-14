import { IntelligenceExperience } from "@/components/quiz/IntelligenceExperience";
import { IntelligenceGuide } from "@/components/quiz/IntelligenceGuide";
import { SiteShell } from "@/components/SiteShell";
import { getDefaultLocale, getTranslations } from "@/lib/i18n";
import { quickIntelligenceCopy, quickIntelligenceQuestions } from "@/lib/quickIntelligence";
import { intelligenceLocalePaths, intelligenceLocales } from "@/lib/intelligenceRoutes";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { buildMetadata, intelligenceAlternates } from "@/lib/seo";

export const metadata = buildMetadata({
  title: quickIntelligenceCopy.title,
  description: quickIntelligenceCopy.description,
  path: intelligenceTest.path,
  alternates: intelligenceAlternates("en"),
});

export default function IntelligenceTestPage() {
  const locale = getDefaultLocale();
  const translations = getTranslations(locale);

  return (
    <SiteShell availableLocales={[...intelligenceLocales]} localePaths={intelligenceLocalePaths} currentPath={intelligenceTest.path} locale={locale} translations={translations}>
      <IntelligenceExperience copy={quickIntelligenceCopy} questions={quickIntelligenceQuestions}
        loadingLabel={translations.ad.loading} locale="en" />
      <IntelligenceGuide locale="en" />
    </SiteShell>
  );
}
