import { GalleryExperience } from "@/components/gallery/GalleryExperience";
import { REWARDED_ARTICLE_BODY_CLASS, RewardedGalleryArticle } from "@/components/gallery/RewardedGalleryArticle";
import { ExperienceThemeBoundary } from "@/components/experience/ExperienceThemeBoundary";
import type { GalleryManifest } from "@/lib/galleries";
import { galleryArticleTheme } from "@/lib/galleries";
import { getTranslations } from "@/lib/i18n";
import { localeLanguageTag } from "@/lib/localeConfig";
import { SHARED_SHELL_CSS_HREF } from "@/lib/quizzes";
import { absoluteUrl, getGalleryPath } from "@/lib/seo";
import { siteConfig } from "@/lib/siteConfig";

export function GalleryTemplate({ gallery }: { gallery: GalleryManifest }) {
  const path = getGalleryPath(gallery.slug, gallery.locale);
  const translations = getTranslations(gallery.locale);
  const rewardedArticle = gallery.gallery.flow === "rewarded-article";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: gallery.metadata.title,
    description: gallery.metadata.description,
    inLanguage: localeLanguageTag(gallery.locale),
    datePublished: gallery.publishedAt,
    url: absoluteUrl(path),
    ...(rewardedArticle ? {
      ...(gallery.items[0].image ? { image: absoluteUrl(gallery.items[0].image.src) } : {}),
      isAccessibleForFree: false,
      hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: `.${REWARDED_ARTICLE_BODY_CLASS}` },
    } : {}),
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.siteUrl,
    },
  };
  const articleSchema = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  if (rewardedArticle) return (
    <>
      <script dangerouslySetInnerHTML={{ __html: articleSchema }} type="application/ld+json" />
      <RewardedGalleryArticle gallery={gallery} loadingLabel={translations.ad.loading} />
    </>
  );

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: articleSchema }}
        type="application/ld+json"
      />
      <style dangerouslySetInnerHTML={{ __html: `html,body{background:${galleryArticleTheme.colors.page}}` }} />
      <ExperienceThemeBoundary shellCssHref={SHARED_SHELL_CSS_HREF} theme={galleryArticleTheme}>
        <div className="gallery-article quiz-engine__flow-container">
          <GalleryExperience gallery={gallery} key={`${gallery.slug}:${gallery.locale}`} loadingLabel={translations.ad.loading} path={path} />
        </div>
      </ExperienceThemeBoundary>
    </>
  );
}
