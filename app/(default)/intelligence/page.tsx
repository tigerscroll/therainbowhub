import { RewardedArticleContinue } from "@/components/gallery/RewardedArticleContinue";
import { QuickIntelligenceQuiz } from "@/components/quiz/QuickIntelligenceQuiz";
import { SiteShell } from "@/components/SiteShell";
import { getDefaultLocale, getTranslations } from "@/lib/i18n";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: intelligenceTest.title,
  description: intelligenceTest.description,
  path: intelligenceTest.path,
  alternates: { canonical: absoluteUrl(intelligenceTest.path) },
});

export default function IntelligenceTestPage() {
  const locale = getDefaultLocale();
  const translations = getTranslations(locale);

  return (
    <SiteShell availableLocales={[locale]} currentPath={intelligenceTest.path} locale={locale} translations={translations}>
      <RewardedArticleContinue
        articleId="intelligence-test"
        followUp="intelligence"
        image={null}
        loadingLabel={translations.ad.loading}
        popup={intelligenceTest.popup}
        title={intelligenceTest.title}
      >
        <QuickIntelligenceQuiz />
      </RewardedArticleContinue>
    </SiteShell>
  );
}
