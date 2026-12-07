import adultOnlyEvents from "@/data/galleries/adult-only-events.json";
import adultOnlyBeaches from "@/data/galleries/adult-only-beaches.json";
import adultOnlyBeachesAr from "@/data/galleries/adult-only-beaches.ar.json";
import adultOnlyBeachesDe from "@/data/galleries/adult-only-beaches.de.json";
import adultOnlyBeachesEs from "@/data/galleries/adult-only-beaches.es.json";
import adultOnlyBeachesFr from "@/data/galleries/adult-only-beaches.fr.json";
import adultOnlyBeachesHi from "@/data/galleries/adult-only-beaches.hi.json";
import adultOnlyBeachesId from "@/data/galleries/adult-only-beaches.id.json";
import adultOnlyBeachesIt from "@/data/galleries/adult-only-beaches.it.json";
import adultOnlyBeachesNl from "@/data/galleries/adult-only-beaches.nl.json";
import adultOnlyBeachesPt from "@/data/galleries/adult-only-beaches.pt.json";
import adultOnlyHotels from "@/data/galleries/adults-only-hotels.json";
import adultOnlyParadise from "@/data/galleries/adults-only-paradise.json";
import adultOnlyParadiseAr from "@/data/galleries/adults-only-paradise.ar.json";
import adultOnlyParadiseDe from "@/data/galleries/adults-only-paradise.de.json";
import adultOnlyParadiseEs from "@/data/galleries/adults-only-paradise.es.json";
import adultOnlyParadiseFr from "@/data/galleries/adults-only-paradise.fr.json";
import adultOnlyParadiseHi from "@/data/galleries/adults-only-paradise.hi.json";
import adultOnlyParadiseId from "@/data/galleries/adults-only-paradise.id.json";
import adultOnlyParadiseIt from "@/data/galleries/adults-only-paradise.it.json";
import adultOnlyParadiseNl from "@/data/galleries/adults-only-paradise.nl.json";
import adultOnlyParadisePt from "@/data/galleries/adults-only-paradise.pt.json";
import hospiceNurses from "@/data/galleries/hospice-nurses.json";
import dentalImplants from "@/data/galleries/dentalimplants.json";
import hearingAids from "@/data/galleries/hearingaids.json";
import lostPhotos from "@/data/galleries/photo.json";
import catAffection from "@/data/galleries/cat.json";
import memoryTest from "@/data/galleries/memory-test.json";
import mobilityScooter from "@/data/galleries/mobilityscooter.json";
import mobilityScooterDe from "@/data/galleries/mobilityscooter.de.json";
import mobilityScooterFr from "@/data/galleries/mobilityscooter.fr.json";
import nudeArt from "@/data/galleries/nude-art.json";
import perfectlyTimed from "@/data/galleries/perfectly-timed.json";
import perfectlyTimedAr from "@/data/galleries/perfectly-timed.ar.json";
import perfectlyTimedDe from "@/data/galleries/perfectly-timed.de.json";
import perfectlyTimedGr from "@/data/galleries/perfectly-timed.gr.json";
import perfectlyTimedEs from "@/data/galleries/perfectly-timed.es.json";
import perfectlyTimedFr from "@/data/galleries/perfectly-timed.fr.json";
import perfectlyTimedIt from "@/data/galleries/perfectly-timed.it.json";
import perfectlyTimedNl from "@/data/galleries/perfectly-timed.nl.json";
import perfectlyTimedPt from "@/data/galleries/perfectly-timed.pt.json";
import perfectlyTimedTh from "@/data/galleries/perfectly-timed.th.json";
import perfectlyTimedHi from "@/data/galleries/perfectly-timed.hi.json";
import perfectlyTimedTr from "@/data/galleries/perfectly-timed.tr.json";
import perfectlyTimedId from "@/data/galleries/perfectly-timed.id.json";
import perfectlyTimedBn from "@/data/galleries/perfectly-timed.bn.json";
import perfectlyTimedFil from "@/data/galleries/perfectly-timed.fil.json";
import perfectlyTimedVi from "@/data/galleries/perfectly-timed.vi.json";
import perfectlyTimedUr from "@/data/galleries/perfectly-timed.ur.json";
import perfectlyTimedMs from "@/data/galleries/perfectly-timed.ms.json";
import perfectlyTimedJa from "@/data/galleries/perfectly-timed.ja.json";
import wildResorts from "@/data/galleries/wild-resorts.json";
import wildResortsDe from "@/data/galleries/wild-resorts.de.json";
import wildResortsFr from "@/data/galleries/wild-resorts.fr.json";
import { isSupportedLocale, type SupportedLocale } from "@/lib/localeConfig";
import { isArticlePopupQuestions, type ArticlePopupQuestions } from "@/components/gallery/popupQuestions";
import type { QuizTheme } from "@/lib/quizzes";

export type GalleryItem = {
  id: string;
  image?: {
    alt: string;
    src: string;
    width?: number;
    height?: number;
  };
  number: number;
  title: string;
  paragraphs: string[];
  steps?: { title: string; text: string }[];
};

export type RewardedArticlePopup = {
  title: string;
  intro: string;
  cta: string;
  adNote: string;
};

export type GalleryManifest = {
  version: 1;
  slug: string;
  locale: SupportedLocale;
  publishedAt: string;
  metadata: {
    description: string;
    title: string;
  };
  landing: {
    adNote: string;
    cta: string;
    ctaOptions?: string[];
    ctaTone?: "positive";
    eyebrow: string;
    intro: string;
    popupTitle?: string;
    rewardedPopup?: RewardedArticlePopup;
    followUpQuestions?: ArticlePopupQuestions;
    presentation?: "overlay" | "page";
    title: string;
  };
  gallery: {
    cardEyebrow: string;
    cardFooter: string;
    completeCopy: string;
    completeEyebrow: string;
    completeTitle: string;
    continueLabel?: string;
    finishLabel: string;
    flow?: "article" | "gallery" | "rewarded-article" | "slides";
    introduction: string[];
    nextLabel: string;
    restartLabel: string;
    rewardedSlides?: boolean;
    sources?: {
      title: string;
      visible?: boolean;
      links: { title: string; url: string }[];
    };
  };
  items: GalleryItem[];
};

function isGalleryManifest(value: unknown): value is GalleryManifest {
  if (!value || typeof value !== "object") return false;
  const manifest = value as Partial<GalleryManifest>;
  return manifest.version === 1
    && typeof manifest.locale === "string"
    && isSupportedLocale(manifest.locale)
    && typeof manifest.slug === "string"
    && typeof manifest.publishedAt === "string"
    && typeof manifest.metadata?.title === "string"
    && typeof manifest.metadata.description === "string"
    && typeof manifest.landing?.title === "string"
    && typeof manifest.landing.intro === "string"
    && (manifest.landing.popupTitle === undefined || (typeof manifest.landing.popupTitle === "string" && manifest.landing.popupTitle.trim().length > 0))
    && (manifest.landing.rewardedPopup === undefined || (manifest.gallery?.flow === "rewarded-article"
      && manifest.landing.rewardedPopup !== null
      && ["title", "intro", "cta", "adNote"].every(key => {
        const text = manifest.landing!.rewardedPopup![key as keyof RewardedArticlePopup];
        return typeof text === "string" && text.trim().length > 0;
      })))
    && (manifest.landing.followUpQuestions === undefined || (manifest.landing.presentation === "overlay"
      && manifest.gallery?.flow === "article" && isArticlePopupQuestions(manifest.landing.followUpQuestions)))
    && typeof manifest.landing.cta === "string"
    && (manifest.landing.ctaOptions === undefined || (Array.isArray(manifest.landing.ctaOptions)
      && manifest.landing.ctaOptions.length >= 2 && manifest.landing.ctaOptions.length <= 4
      && manifest.landing.ctaOptions.every(option => typeof option === "string" && option.trim().length > 0)
      && new Set(manifest.landing.ctaOptions).size === manifest.landing.ctaOptions.length))
    && (manifest.landing.ctaTone === undefined || manifest.landing.ctaTone === "positive")
    && typeof manifest.landing.adNote === "string"
    && typeof manifest.landing.eyebrow === "string"
    && (manifest.landing.presentation === undefined || manifest.landing.presentation === "overlay" || manifest.landing.presentation === "page")
    && typeof manifest.gallery?.nextLabel === "string"
    && typeof manifest.gallery.finishLabel === "string"
    && typeof manifest.gallery.cardEyebrow === "string"
    && typeof manifest.gallery.cardFooter === "string"
    && typeof manifest.gallery.completeEyebrow === "string"
    && typeof manifest.gallery.completeTitle === "string"
    && typeof manifest.gallery.completeCopy === "string"
    && typeof manifest.gallery.restartLabel === "string"
    && (manifest.gallery.sources === undefined || (
      typeof manifest.gallery.sources.title === "string"
      && manifest.gallery.sources.title.length > 0
      && (manifest.gallery.sources.visible === undefined || typeof manifest.gallery.sources.visible === "boolean")
      && Array.isArray(manifest.gallery.sources.links)
      && manifest.gallery.sources.links.length > 0
      && manifest.gallery.sources.links.every(link => link
        && typeof link.title === "string"
        && link.title.length > 0
        && typeof link.url === "string"
        && /^https:\/\//.test(link.url))
    ))
    && (manifest.gallery.continueLabel === undefined || typeof manifest.gallery.continueLabel === "string")
    && (manifest.gallery.flow === undefined || manifest.gallery.flow === "article" || manifest.gallery.flow === "gallery" || manifest.gallery.flow === "rewarded-article" || manifest.gallery.flow === "slides")
    && (manifest.gallery.flow !== "slides" || (
      manifest.gallery.nextLabel.trim().length > 0 && manifest.gallery.restartLabel.trim().length > 0 && manifest.landing.adNote.trim().length > 0))
    && (manifest.gallery.rewardedSlides === undefined || (manifest.gallery.flow === "slides" && typeof manifest.gallery.rewardedSlides === "boolean"))
    && Array.isArray(manifest.gallery.introduction)
    && manifest.gallery.introduction.every(item => typeof item === "string")
    && Array.isArray(manifest.items)
    && manifest.items.length > 0
    && manifest.items.every((item, index) => item
      && typeof item.id === "string"
      && item.number === index + 1
      && typeof item.title === "string"
      && (item.image === undefined || (typeof item.image === "object"
        && typeof item.image.alt === "string"
        && item.image.alt.length > 0
        && typeof item.image.src === "string"
        && item.image.src.length > 0))
      && Array.isArray(item.paragraphs)
      && item.paragraphs.length > 0
      && item.paragraphs.every(paragraph => typeof paragraph === "string")
      && (item.steps === undefined || (manifest.gallery!.flow === "rewarded-article"
        && Array.isArray(item.steps)
        && item.steps.length > 0
        && item.steps.every(step => step
          && typeof step.title === "string" && step.title.trim().length > 0
          && typeof step.text === "string" && step.text.trim().length > 0)))
      && ((manifest.gallery!.flow !== "rewarded-article" && manifest.gallery!.flow !== "slides") || (
        item.paragraphs.length === 1 && (item.image === undefined || (
          item.image.src.startsWith("/images/")
          && Number.isInteger(item.image.width) && Number(item.image.width) > 0
          && Number.isInteger(item.image.height) && Number(item.image.height) > 0
        ))
      )));
}

const galleryManifests = [
  adultOnlyBeaches,
  adultOnlyBeachesAr,
  adultOnlyBeachesDe,
  adultOnlyBeachesEs,
  adultOnlyBeachesFr,
  adultOnlyBeachesHi,
  adultOnlyBeachesId,
  adultOnlyBeachesIt,
  adultOnlyBeachesNl,
  adultOnlyBeachesPt,
  adultOnlyEvents,
  adultOnlyHotels,
  adultOnlyParadise,
  adultOnlyParadiseAr,
  adultOnlyParadiseDe,
  adultOnlyParadiseEs,
  adultOnlyParadiseFr,
  adultOnlyParadiseHi,
  adultOnlyParadiseId,
  adultOnlyParadiseIt,
  adultOnlyParadiseNl,
  adultOnlyParadisePt,
  hospiceNurses,
  dentalImplants,
  hearingAids,
  lostPhotos,
  catAffection,
  memoryTest,
  mobilityScooter,
  mobilityScooterDe,
  mobilityScooterFr,
  nudeArt,
  perfectlyTimed,
  perfectlyTimedAr,
  perfectlyTimedDe,
  perfectlyTimedGr,
  perfectlyTimedEs,
  perfectlyTimedFr,
  perfectlyTimedIt,
  perfectlyTimedNl,
  perfectlyTimedPt,
  perfectlyTimedTh,
  perfectlyTimedHi,
  perfectlyTimedTr,
  perfectlyTimedId,
  perfectlyTimedBn,
  perfectlyTimedFil,
  perfectlyTimedVi,
  perfectlyTimedUr,
  perfectlyTimedMs,
  perfectlyTimedJa,
  wildResorts,
  wildResortsDe,
  wildResortsFr,
].map((value) => {
  if (!isGalleryManifest(value)) throw new Error("Invalid gallery manifest.");
  return value;
});

export const galleryArticleTheme: QuizTheme = {
  id: "controversial-art-gallery",
  preset: "editorial",
  layout: { landing: "split", questions: "card", results: "immersive" },
  colors: {
    page: "#1b1515",
    pageAlt: "#3a2021",
    surface: "#f1e6d1",
    surfaceRaised: "#fffaf0",
    text: "#241815",
    muted: "#75675c",
    primary: "#711f28",
    primaryText: "#fff8e8",
    border: "#a77b3e",
    correct: "#52705d",
    incorrect: "#9b3943",
  },
  typography: { heading: "serif", body: "sans" },
  shape: { cardRadius: "20px", buttonRadius: "14px" },
  effects: { shadow: "dramatic", texture: "grain" },
  header: {
    background: "linear-gradient(90deg, #1a1112, #401a20 54%, #1a1112)",
    text: "#fff5dc",
    border: "#b58a49",
    shadow: "0 8px 28px rgba(12, 7, 8, .34)",
  },
};

export function getAllGalleries(locale: SupportedLocale = "en") {
  return galleryManifests.filter(gallery => gallery.locale === locale);
}

export function getGalleryBySlug(slug: string, locale: SupportedLocale = "en") {
  return galleryManifests.find(gallery => gallery.slug === slug && gallery.locale === locale);
}

export function getGalleryLocales(slug: string) {
  return galleryManifests
    .filter(gallery => gallery.slug === slug)
    .map(gallery => gallery.locale);
}
