import { getDefaultLocale, getSiteLocales, getSupportedLocales } from "@/lib/i18n";
import { getAllGalleries } from "@/lib/galleries";
import { getAllQuizzes } from "@/lib/quizzes";
import { isPhotoLocale, perfectlyTimedPhotos } from "@/lib/perfectlyTimedPhotos";

export type TopLevelContentRoute = {
  kind: "gallery" | "locale-home" | "quiz";
  segment: string;
};

export type TwoSegmentContentRoute = {
  first: string;
  kind: "localized-gallery" | "localized-quiz";
  second: string;
};

function assertUniqueRoute(keys: Set<string>, key: string, label: string) {
  if (keys.has(key)) throw new Error(`${label} conflicts with another generated content route.`);
  keys.add(key);
}

export function getTopLevelContentRoutes(): TopLevelContentRoute[] {
  const defaultLocale = getDefaultLocale();
  const routes: TopLevelContentRoute[] = [];
  const keys = new Set<string>();

  for (const locale of getSiteLocales().filter((item) => item !== defaultLocale)) {
    assertUniqueRoute(keys, locale, `Locale route /${locale}`);
    routes.push({ kind: "locale-home", segment: locale });
  }
  for (const gallery of getAllGalleries()) {
    assertUniqueRoute(keys, gallery.slug, `Gallery route /${gallery.slug}`);
    routes.push({ kind: "gallery", segment: gallery.slug });
  }
  for (const quiz of getAllQuizzes(defaultLocale, { includeUnlisted: true })) {
    assertUniqueRoute(keys, quiz.slug, `Quiz route /${quiz.slug}`);
    routes.push({ kind: "quiz", segment: quiz.slug });
  }
  return routes;
}

export function getTwoSegmentContentRoutes(): TwoSegmentContentRoute[] {
  const defaultLocale = getDefaultLocale();
  const routes: TwoSegmentContentRoute[] = [];
  const keys = new Set<string>();

  for (const locale of getSupportedLocales().filter((item) => item !== defaultLocale)) {
    if (isPhotoLocale(locale)) {
      const key = `${locale}/${perfectlyTimedPhotos.slug}`;
      assertUniqueRoute(keys, key, `Localized gallery route /${key}`);
      routes.push({ first: locale, kind: "localized-gallery", second: perfectlyTimedPhotos.slug });
    }
    for (const gallery of getAllGalleries(locale)) {
      const key = `${locale}/${gallery.slug}`;
      assertUniqueRoute(keys, key, `Localized gallery route /${key}`);
      routes.push({ first: locale, kind: "localized-gallery", second: gallery.slug });
    }
    for (const quiz of getAllQuizzes(locale, { includeUnlisted: true })) {
      const key = `${locale}/${quiz.slug}`;
      assertUniqueRoute(keys, key, `Localized quiz route /${key}`);
      routes.push({ first: locale, kind: "localized-quiz", second: quiz.slug });
    }
  }
  return routes;
}
