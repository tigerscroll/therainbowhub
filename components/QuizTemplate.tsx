import { QuizEngine } from "@/components/quiz/QuizEngine";
import { quizStartBridgeScript } from "@/components/quiz/earlyQuizStart";
import { getQuizStorageKey, PROGRESS_TTL_MS } from "@/components/quiz/progressStorage";
import { ExperienceThemeBoundary } from "@/components/experience/ExperienceThemeBoundary";
import type { SupportedLocale, Translations } from "@/lib/i18n";
import { localeLanguageTag } from "@/lib/localeConfig";
import type { Quiz } from "@/lib/quizzes";
import { getQuizRecommendations } from "@/lib/quizzes";
import { absoluteUrl, getQuizPath } from "@/lib/seo";
import { siteConfig } from "@/lib/siteConfig";

type QuizTemplateProps = {
  locale: SupportedLocale;
  quiz: Quiz;
  translations: Translations;
};

export function QuizTemplate({ locale, quiz, translations }: QuizTemplateProps) {
  const storageKey = getQuizStorageKey(quiz.slug, locale);
  const recommendations = getQuizRecommendations(
    quiz.slug,
    locale,
    (slug) => getQuizPath(locale, slug),
  );
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: quiz.title,
    description: quiz.summary,
    inLanguage: localeLanguageTag(locale),
    url: absoluteUrl(getQuizPath(locale, quiz.slug)),
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.siteUrl,
    },
  };

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        type="application/ld+json"
      />
      <style
        data-quiz-boot-background={quiz.slug}
        dangerouslySetInnerHTML={{
          __html: `html,body{background:${quiz.theme.colors.page}}`,
        }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: quizStartBridgeScript(storageKey),
        }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){${quiz.engine.hardRefreshQuestions ? 'try{history.scrollRestoration="manual"}catch(e){}' : ''}try{document.documentElement.style.background=${JSON.stringify(quiz.theme.colors.page)};document.body.style.background=${JSON.stringify(quiz.theme.colors.page)};var k=${JSON.stringify(storageKey)},r=null;try{r=window.sessionStorage.getItem(k)}catch(e){}if(!r){try{r=window.localStorage.getItem(k)}catch(e){}}if(r){var p=JSON.parse(r),t=Date.parse(p.updatedAt),a=Date.now()-t;if(Number.isFinite(t)&&a>=0&&a<${PROGRESS_TTL_MS})document.documentElement.classList.add("quiz-resuming")}}catch(e){}})();`,
        }}
      />
      <ExperienceThemeBoundary displayLayout={quiz.engine.displayAds} shellCssHref={quiz.shellCssHref} theme={quiz.theme} themeCssHref={quiz.themeCssHref}>
        <div className="quiz-engine__flow-container" data-quiz-reload={quiz.engine.hardRefreshQuestions || undefined}>
          <QuizEngine
            locale={locale}
            quiz={quiz}
            recommendations={recommendations}
            translations={translations}
          />
        </div>
      </ExperienceThemeBoundary>
    </>
  );
}
