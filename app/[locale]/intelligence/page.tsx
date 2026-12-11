import { notFound } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { IntelligenceExperience } from "@/components/quiz/IntelligenceExperience";
import { IntelligenceGuide } from "@/components/quiz/IntelligenceGuide";
import { getTranslations } from "@/lib/i18n";
import { getLocalizedIntelligenceCareer } from "@/lib/intelligenceLocales/career";
import { getIntelligencePath, intelligenceLocalePaths, intelligenceLocales, isLocalizedIntelligenceLocale, localizedIntelligenceLocales } from "@/lib/intelligenceRoutes";
import { buildMetadata, intelligenceAlternates } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedIntelligenceLocales.map(locale => ({locale}));
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedIntelligenceLocale(locale)) notFound();
  const { title, description } = getLocalizedIntelligenceCareer(locale).copy;
  return buildMetadata({ title, description, locale, path: getIntelligencePath(locale), alternates: intelligenceAlternates(locale) });
}

export default async function LocalizedIntelligencePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedIntelligenceLocale(locale)) notFound();
  const translations = getTranslations(locale);
  const {copy, questions, result} = getLocalizedIntelligenceCareer(locale);
  return (
    <SiteShell availableLocales={[...intelligenceLocales]} localePaths={intelligenceLocalePaths} currentPath={getIntelligencePath(locale)} locale={locale} translations={translations}>
      <IntelligenceExperience copy={copy} questions={questions} loadingLabel={translations.ad.loading} locale={locale} career={result} />
      <IntelligenceGuide locale={locale} />
    </SiteShell>
  );
}
