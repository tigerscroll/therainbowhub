import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
  title: "About the Intelligence Test",
  sections: [
    ["How to play",
      "Select Start Test. If you see an ad notice, finish the short ad to start. Choose one of three answers for each of the ten questions. The green bar tracks your progress. There’s no time limit.",
      "After the last question, select See Results. If a short ad is required, you’ll see a notice there. Finish the ad and close it to reveal your score."],
    ["What the questions cover",
      "Each puzzle tests a different skill, from spotting a tiny difference between two codes to following a rotation or comparing probabilities. For a number sequence, try looking at the gaps between neighbouring numbers. For a logic question, check which conclusion must be true."],
    ["How to read your results",
      "Your score is out of ten. The review shows your choices alongside the correct answers. The quiz compares the percentage you got right in each skill area to suggest jobs you might enjoy exploring.",
      "This is a puzzle game, not an IQ test or a professional career assessment. Your interests and experience matter too."],
  ],
};

export function IntelligenceGuide({ locale }: { locale: IntelligenceLocale }) {
  const {title, sections} = locale === "en" ? englishGuide : getLocalizedIntelligenceGuide(locale);
  return (
    <section className={styles.guide} aria-labelledby="intelligence-guide-title" data-intelligence-guide>
      <div>
        <h2 id="intelligence-guide-title">{title}</h2>
        {sections.map(([heading, ...paragraphs]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
      </div>
    </section>
  );
}
