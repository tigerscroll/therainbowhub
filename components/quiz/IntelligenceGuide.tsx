import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
  title: "About the Quick Intelligence Test",
  sections: [
    ["How to play",
      "Select Start Test to begin. There are 10 rounds with seven questions each. Pick one of three answers. In the memory round, study the sequence before revealing the question. There’s no time limit.",
      "An ad may appear when you start or move between rounds. If a short ad is needed for the final score, you’ll see a prompt at the end."],
    ["How scoring works",
      "Your game score starts at 100 and updates after each round. It reflects your accuracy so far, with more weight on later rounds. Five or more correct answers count as a round win. Keep winning to build a streak.",
      "Every five rounds, look for your strongest topic. At the end you can review all your answers, with an explanation for each puzzle."],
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
