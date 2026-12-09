import type { Metadata } from "next";
import { campaignGuides, mobilityGuide, safariGuide, tvGuide } from "@/lib/campaignGuides";
import { getMobilityPath, mobilityLocales, type MobilityLocale } from "@/lib/mobilityRoutes";
import { getSafariPath, safariLocales, type SafariLocale } from "@/lib/safariRoutes";
import { getTvPath, tvLocales, type TvLocale } from "@/lib/tvRoutes";
import { getInfoPage, infoPageSlugs, type InfoPageSlug } from "@/lib/infoPages";
import { getDefaultLocale, getSiteLocales, type SupportedLocale } from "@/lib/i18n";
import { getAllGalleries, getGalleryLocales } from "@/lib/galleries";
import { deathClockTest } from "@/lib/deathClockTest";
import { deathClockLocales, getDeathClockPath, type DeathClockLocale } from "@/lib/deathClockRoutes";
import { intelligenceTest } from "@/lib/intelligenceTest";
import { getIntelligencePath, intelligenceLocales, type IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { getAllQuizzes, getQuizLocales } from "@/lib/quizzes";
import { siteConfig } from "@/lib/siteConfig";
import { localeLanguageTag } from "@/lib/localeConfig";
import { getPerfectlyTimedPhotosPath, perfectlyTimedPhotoLocales, perfectlyTimedPhotos, type PhotoLocale } from "@/lib/perfectlyTimedPhotos";

const defaultLocale = getDefaultLocale();

const siteBaseUrl = siteConfig.siteUrl.replace(/\/+$/, "");

export function absoluteUrl(pathname: string) {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${siteBaseUrl}${normalizedPath === "/" ? "" : normalizedPath}`;
}

export function getHomePath(locale: SupportedLocale) {
  return locale === defaultLocale ? "/" : `/${locale}`;
}

export function getQuizPath(locale: SupportedLocale, slug: string) {
  return locale === defaultLocale ? `/${slug}` : `/${locale}/${slug}`;
}

export function getGalleryPath(slug: string, locale: SupportedLocale = defaultLocale) {
  return locale === defaultLocale ? `/${slug}` : `/${locale}/${slug}`;
}

export function galleryAlternates(slug: string, locale: SupportedLocale = defaultLocale) {
  const locales = getGalleryLocales(slug);
  const canonical = absoluteUrl(getGalleryPath(slug, locale));
  return {
    canonical,
    languages: {
      ...languageAlternates((item) => getGalleryPath(slug, item), locales),
      "x-default": absoluteUrl(getGalleryPath(slug, defaultLocale)),
    },
  };
}

export function perfectlyTimedPhotosAlternates(locale: "en" | PhotoLocale) {
  return {
    canonical: absoluteUrl(getPerfectlyTimedPhotosPath(locale)),
    languages: {
      ...languageAlternates(getPerfectlyTimedPhotosPath, perfectlyTimedPhotoLocales),
      "x-default": absoluteUrl(perfectlyTimedPhotos.path),
    },
  };
}

export function safariAlternates(locale: SafariLocale) {
  return {
    canonical: absoluteUrl(getSafariPath(locale)),
    languages: { ...languageAlternates(getSafariPath, safariLocales), "x-default": absoluteUrl(safariGuide.path) },
  };
}

export function tvAlternates(locale: TvLocale) {
  return {
    canonical: absoluteUrl(getTvPath(locale)),
    languages: { ...languageAlternates(getTvPath, tvLocales), "x-default": absoluteUrl(tvGuide.path) },
  };
}

export function intelligenceAlternates(locale: IntelligenceLocale) {
  return {
    canonical: absoluteUrl(getIntelligencePath(locale)),
    languages: { ...languageAlternates(getIntelligencePath, intelligenceLocales), "x-default": absoluteUrl(intelligenceTest.path) },
  };
}

export function deathClockAlternates(locale: DeathClockLocale) {
  return {
    canonical: absoluteUrl(getDeathClockPath(locale)),
    languages: { ...languageAlternates(getDeathClockPath, deathClockLocales), "x-default": absoluteUrl(deathClockTest.path) },
  };
}

export function mobilityAlternates(locale: MobilityLocale) {
  return {
    canonical: absoluteUrl(getMobilityPath(locale)),
    languages: { ...languageAlternates(getMobilityPath, mobilityLocales), "x-default": absoluteUrl(mobilityGuide.path) },
  };
}

export function getInfoPath(locale: SupportedLocale, slug: InfoPageSlug) {
  return locale === defaultLocale ? `/info/${slug}` : `/${locale}/info/${slug}`;
}

function languageAlternates<Locale extends SupportedLocale>(pathForLocale: (locale: Locale) => string, locales: readonly Locale[]) {
  return Object.fromEntries(
    locales.map((locale) => [localeLanguageTag(locale), absoluteUrl(pathForLocale(locale))]),
  ) as Record<string, string>;
}

export function homeAlternates() {
  return {
    canonical: absoluteUrl("/"),
    languages: {
      ...languageAlternates(getHomePath, getSiteLocales()),
      "x-default": absoluteUrl("/"),
    },
  };
}

export function quizAlternates(slug: string) {
  const locales = getQuizLocales(slug);

  return {
    canonical: absoluteUrl(getQuizPath(defaultLocale, slug)),
    languages: {
      ...languageAlternates((locale) => getQuizPath(locale, slug), locales),
      "x-default": absoluteUrl(getQuizPath(defaultLocale, slug)),
    },
  };
}

export function localizedQuizAlternates(locale: SupportedLocale, slug: string) {
  const locales = getQuizLocales(slug);

  return {
    canonical: absoluteUrl(getQuizPath(locale, slug)),
    languages: {
      ...languageAlternates((item) => getQuizPath(item, slug), locales),
      "x-default": absoluteUrl(getQuizPath(defaultLocale, slug)),
    },
  };
}

export function localizedHomeAlternates(locale: SupportedLocale) {
  return {
    canonical: absoluteUrl(getHomePath(locale)),
    languages: {
      ...languageAlternates(getHomePath, getSiteLocales()),
      "x-default": absoluteUrl("/"),
    },
  };
}

export function infoAlternates(locale: SupportedLocale, slug: InfoPageSlug) {
  return {
    canonical: absoluteUrl(getInfoPath(locale, slug)),
    languages: {
      ...languageAlternates((item) => getInfoPath(item, slug), getSiteLocales()),
      "x-default": absoluteUrl(getInfoPath(defaultLocale, slug)),
    },
  };
}

function withSiteName(title: string) {
  const normalizedTitle = title.trim();
  return normalizedTitle.toLocaleLowerCase().includes(siteConfig.name.toLocaleLowerCase())
    ? normalizedTitle
    : `${normalizedTitle} - ${siteConfig.name}`;
}

function clampMetaDescription(description: string, maxLength = 160) {
  const normalizedDescription = description.replace(/\s+/g, " ").trim();
  if (normalizedDescription.length <= maxLength) return normalizedDescription;

  const candidate = normalizedDescription.slice(0, maxLength - 1);
  const wordBoundary = candidate.lastIndexOf(" ");
  const cutoff = wordBoundary > maxLength * 0.7 ? wordBoundary : candidate.length;
  return `${candidate.slice(0, cutoff).trimEnd()}…`;
}

export function buildMetadata({
  description,
  locale = defaultLocale,
  path,
  title,
  alternates,
  image,
}: {
  alternates: Metadata["alternates"];
  description: string;
  image?: {
    alt: string;
    height: number;
    path: string;
    width: number;
  };
  locale?: SupportedLocale;
  path: string;
  title: string;
}): Metadata {
  const url = absoluteUrl(path);
  const metadataDescription = clampMetaDescription(description);
  const metadataTitle = withSiteName(title);
  const metadataImage = image ?? {
    alt: siteConfig.name,
    height: 630,
    path: "/og-default.svg",
    width: 1200,
  };
  const imageUrl = absoluteUrl(metadataImage.path);

  return {
    title: {
      absolute: metadataTitle,
    },
    description: metadataDescription,
    alternates,
    openGraph: {
      description: metadataDescription,
      locale: localeLanguageTag(locale),
      siteName: siteConfig.name,
      title: metadataTitle,
      type: "website",
      url,
      images: [
        {
          url: imageUrl,
          width: metadataImage.width,
          height: metadataImage.height,
          alt: metadataImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      description: metadataDescription,
      title: metadataTitle,
      images: [imageUrl],
    },
  };
}

export function getSitemapEntries() {
  const localeContentDate = (locale: SupportedLocale) => new Date(Math.max(
    ...getAllQuizzes(locale).map((quiz) => Date.parse(quiz.publishedAt)),
    ...infoPageSlugs.map((slug) => Date.parse(`${getInfoPage(locale, slug).lastModified}T00:00:00Z`)),
  ));
  const entries: Array<{
    changeFrequency: "daily" | "weekly" | "monthly";
    lastModified: Date;
    priority: number;
    url: string;
  }> = [
    {
      url: absoluteUrl("/"),
      lastModified: localeContentDate(defaultLocale),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    ...intelligenceLocales.map(locale => ({
      url: absoluteUrl(getIntelligencePath(locale)),
      lastModified: new Date(intelligenceTest.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...deathClockLocales.map(locale => ({
      url: absoluteUrl(getDeathClockPath(locale)),
      lastModified: new Date(deathClockTest.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...perfectlyTimedPhotoLocales.map(locale => ({
      url: absoluteUrl(getPerfectlyTimedPhotosPath(locale)),
      lastModified: new Date(perfectlyTimedPhotos.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...campaignGuides.map(guide => ({
      url: absoluteUrl(guide.path),
      lastModified: new Date(guide.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...safariLocales.filter(locale => locale !== "en").map(locale => ({
      url: absoluteUrl(getSafariPath(locale)),
      lastModified: new Date(safariGuide.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...tvLocales.filter(locale => locale !== "en").map(locale => ({
      url: absoluteUrl(getTvPath(locale)),
      lastModified: new Date(tvGuide.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...mobilityLocales.filter(locale => locale !== "en").map(locale => ({
      url: absoluteUrl(getMobilityPath(locale)),
      lastModified: new Date(mobilityGuide.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  for (const locale of getSiteLocales().filter((item) => item !== defaultLocale)) {
    entries.push({
      url: absoluteUrl(getHomePath(locale)),
      lastModified: localeContentDate(locale),
      changeFrequency: "daily" as const,
      priority: 0.9,
    });
  }

  for (const quiz of getAllQuizzes(defaultLocale)) {
    for (const locale of getQuizLocales(quiz.slug)) {
      const localizedQuiz = getAllQuizzes(locale).find((item) => item.slug === quiz.slug) ?? quiz;
      entries.push({
        url: absoluteUrl(getQuizPath(locale, quiz.slug)),
        lastModified: new Date(localizedQuiz.publishedAt),
        changeFrequency: "weekly" as const,
        priority: locale === defaultLocale ? 0.85 : 0.75,
      });
    }
  }

  for (const gallery of getAllGalleries()) {
    for (const locale of getGalleryLocales(gallery.slug)) {
      const localizedGallery = getAllGalleries(locale).find(item => item.slug === gallery.slug) ?? gallery;
      entries.push({
        url: absoluteUrl(getGalleryPath(gallery.slug, locale)),
        lastModified: new Date(localizedGallery.publishedAt),
        changeFrequency: "monthly" as const,
        priority: locale === defaultLocale ? 0.8 : 0.7,
      });
    }
  }

  for (const slug of infoPageSlugs) {
    for (const locale of getSiteLocales()) {
      entries.push({
        url: absoluteUrl(getInfoPath(locale, slug)),
        lastModified: new Date(`${getInfoPage(locale, slug).lastModified}T00:00:00Z`),
        changeFrequency: "monthly" as const,
        priority: locale === defaultLocale ? 0.45 : 0.35,
      });
    }
  }

  return entries;
}
