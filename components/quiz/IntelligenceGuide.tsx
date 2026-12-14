import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
  title: "About the Quick Intelligence Test",
  sections: [
    ["How to play",
      "Select Start Test. If you see an ad notice, finish the short ad to start. Choose one of three answers for each of the ten questions. The green bar tracks your progress. There’s no time limit.",
      "After the last question, select See Results. If a short ad is required, you’ll see a notice there. Finish the ad and close it to reveal your score."],
    ["What the questions cover",
      "You’ll compare codes, spot a number pattern, solve a symbol puzzle and mentally rotate a card. Then you’ll work through a mystery, a timing puzzle, a race, a coin toss, a cup shuffle and a final maths challenge."],
    ["How to read your results",
      "You get one point for each correct answer. Your scorecard shows your total out of ten, your best streak and your personal best on this device. Review each answer to see the reasoning behind it.",
      "This is a puzzle game. Your score is not an IQ score."],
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
