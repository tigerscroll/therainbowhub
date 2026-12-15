import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
  title: "About the Quick Intelligence Test",
  sections: [
    ["How to play",
      "Select Start Test and watch a short ad to begin. Choose one of three answers for each of seven questions. Take your time: there’s no timer.",
      "You’ll spot small differences, work out number patterns and follow clues. If a short ad is needed to see your results, you’ll see a notice before you choose to watch it."],
    ["How scoring works",
      "Each correct answer counts equally. Your results show how many of the seven puzzles you solved, your game score and your best score on this device. Open the answer review to see the reasoning behind each solution."],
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
