import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
    title: "About the Brain Age Challenge",
    sections: [
      ["How to play",
        "Choose one of three answers. The green bar tracks just the seven questions in this round. There’s no time limit. Every round opens with a featured puzzle, then switches between different skills.",
        "Some visitors watch a short ad to start. An ad may appear when you choose Next Round. Your score is available at every checkpoint without another rewarded ad.",
        "There’s no final round. Six or seven correct answers move you up one difficulty level, up to Master. Four or five keep you at the same level. Three or fewer bring the next round down a level, down to Warm-up."],
      ["What Brain Age means",
        "Brain Age is a game score from 18 to 80. Lower is better. It is not your biological age, a measure of brain health or a medical assessment.",
        "Correct answers lower your score, with a bigger bonus on harder puzzles. After round one, the new round counts twice as much as your previous Brain Age. Your lowest Brain Age stays on this browser when storage is available."],
      ["How to use the checkpoints",
        "The green segments show how many you got right. Your personal best is the lowest Brain Age you’ve reached. The next card previews the opening challenge and difficulty level. Continue whenever you’re ready."],
      ["Is this an IQ test?",
        "No. This game tests puzzle skills, not your IQ or your suitability for a job. If you’re practising for an aptitude test, check the instructions and practice material for the actual assessment."],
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
