import { Fragment } from "react";
import { notFound } from "next/navigation";
import { CampaignGuideEntry } from "@/components/article/CampaignGuideEntry";
import { SiteShell } from "@/components/SiteShell";
import editions from "@/data/safari-campaign-copy.json";
import { adultEditorialPopupStyle } from "@/lib/campaignGuides";
import { getTranslations } from "@/lib/i18n";
import { getSafariPath, isLocalizedSafariLocale, safariLocales } from "@/lib/safariRoutes";
import { buildMetadata, safariAlternates } from "@/lib/seo";

const sources = {
  zarafa: "https://thezarafa.co.za/",
  babohi: "https://newmarkhotels.com/accommodation/babohi-at-qwabi-private-game-reserve",
  lazyHill: "https://lazyhillecolodge.co.za/accommodation/",
  drives: "https://thezarafa.co.za/safaris",
} as const;

type PageProps = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return safariLocales.filter(locale => locale !== "en").map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedSafariLocale(locale)) notFound();
  const { title, description } = editions[locale];
  return buildMetadata({ title, description, locale, path: getSafariPath(locale), alternates: safariAlternates(locale) });
}

export default async function LocalizedSafariGuidePage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocalizedSafariLocale(locale)) notFound();
  const edition = editions[locale];
  const { title, intro, campaignIntro, continueLabel } = edition;

  return (
    <SiteShell availableLocales={[...safariLocales]} currentPath={getSafariPath(locale)} locale={locale} translations={getTranslations(locale)}>
      <CampaignGuideEntry guide={{ title, intro, campaignIntro, continueLabel, popupTitle: title, ...adultEditorialPopupStyle }} actionTone="red" labels={edition.labels} locale={locale}>
        {edition.sections.map(({ heading, body }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>
              {body.split(/\{(zarafa|babohi|lazyHill|drives)\}/g).map((part, index) => {
                if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
                const source = part as keyof typeof sources;
                return <a href={sources[source]} key={index}>{edition.linkLabels[source]}</a>;
              })}
            </p>
          </section>
        ))}
      </CampaignGuideEntry>
    </SiteShell>
  );
}
