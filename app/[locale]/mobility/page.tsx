import { notFound } from "next/navigation";
import { CampaignGuideEntry } from "@/components/article/CampaignGuideEntry";
import { SiteShell } from "@/components/SiteShell";
import beachesCopy from "@/data/beaches-campaign-copy.json";
import editions from "@/data/mobility-campaign-copy.json";
import { getTranslations } from "@/lib/i18n";
import { getMobilityPath, isLocalizedMobilityLocale, mobilityLocalePaths, mobilityLocales } from "@/lib/mobilityRoutes";
import { mobilitySources } from "@/lib/mobilitySources";
import { buildMetadata, mobilityAlternates } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };
const sourceIds = Object.keys(mobilitySources) as (keyof typeof mobilitySources)[];

export const dynamicParams = false;

export function generateStaticParams() {
  return mobilityLocales.filter(isLocalizedMobilityLocale).map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedMobilityLocale(locale)) notFound();
  const { title, description } = editions[locale];
  return buildMetadata({ title, description, locale, path: getMobilityPath(locale), alternates: mobilityAlternates(locale) });
}

export default async function LocalizedMobilityGuidePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedMobilityLocale(locale)) notFound();
  const { title, intro, campaignIntro, popupTitle, startLabel, startNote, sections, officialHeading, sourceLabels, disclaimer } = editions[locale];
  const { labels, continueLabel } = beachesCopy[locale];

  return (
    <SiteShell localePaths={mobilityLocalePaths} currentPath={getMobilityPath(locale)} locale={locale} translations={getTranslations(locale)}>
      <CampaignGuideEntry guide={{ title, intro, campaignIntro, popupTitle, startLabel, startNote, continueLabel }} labels={labels}>
        {sections.map(({ heading, body }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
        <section>
          <h2>{officialHeading}</h2>
          <ul>
            {sourceIds.map(id => (
              <li key={id}><a href={mobilitySources[id]}>{sourceLabels[id]}</a></li>
            ))}
          </ul>
          <p>{disclaimer}</p>
        </section>
      </CampaignGuideEntry>
    </SiteShell>
  );
}
