import { notFound } from "next/navigation";
import { CampaignGuideEntry } from "@/components/article/CampaignGuideEntry";
import { SiteShell } from "@/components/SiteShell";
import beachesCopy from "@/data/beaches-campaign-copy.json";
import editions from "@/data/tv-campaign-copy.json";
import { getTranslations } from "@/lib/i18n";
import { buildMetadata, tvAlternates } from "@/lib/seo";
import { getTvPath, isLocalizedTvLocale, tvLocales } from "@/lib/tvRoutes";
import { weatherClipSources } from "@/lib/tvSources";

type PageProps = { params: Promise<{ locale: string }> };
const sourceIds = Object.keys(weatherClipSources) as (keyof typeof weatherClipSources)[];

export const dynamicParams = false;

export function generateStaticParams() {
  return tvLocales.filter(locale => locale !== "en").map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedTvLocale(locale)) notFound();
  const { title, description } = editions[locale];
  return buildMetadata({ title, description, locale, path: getTvPath(locale), alternates: tvAlternates(locale) });
}

export default async function LocalizedTvGuidePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedTvLocale(locale)) notFound();
  const { title, intro, campaignIntro, continueLabel, popupTitle, sections } = editions[locale];
  const { labels } = beachesCopy[locale];

  return (
    <SiteShell availableLocales={[...tvLocales]} currentPath={getTvPath(locale)} locale={locale} translations={getTranslations(locale)}>
      <CampaignGuideEntry
        guide={{ title, intro, campaignIntro, continueLabel, popupTitle, showStartArrow: true }}
        actionTone="red"
        labels={labels}
        locale={locale}
      >
        {sourceIds.map(id => {
          const { heading, story, context, sourceLabel } = sections[id];
          return (
            <section key={id}>
              <h2>{heading}</h2>
              <p>{story}</p>
              <p>{context} <a href={weatherClipSources[id]}>{sourceLabel}</a>.</p>
            </section>
          );
        })}
      </CampaignGuideEntry>
    </SiteShell>
  );
}
