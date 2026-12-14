import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import type { CareerGuide } from "@/lib/intelligenceCareer";
import { getLocalizedIntelligenceGuide } from "@/lib/intelligenceLocales/career";
import styles from "./IntelligenceExperience.module.css";

const englishGuide: CareerGuide = {
    title: "About the Intelligence and Job Fit Quiz",
    sections: [
      ["How to play",
        "Select Start Test and choose one of three answers for each question. Each round has 10 IQ-style puzzles. The progress bar resets each round, and you’ll see your score out of 10 before moving on. There’s no speed bonus.",
        "An ad may appear between rounds. If you came from a campaign, watch a short ad to start and another to reveal your final results. Your answers stay saved if you need to retry.",
        "Take a moment to check what the question actually asks. A conclusion that could be true is different from one that must be true. On a rotation question, picture the starting position and work through each move in the order given."],
      ["What the questions cover",
        "There are 25 questions in each of four areas. Number and pattern reasoning uses sequences, proportions and probability. Logical deduction asks what follows from a rule and which evidence could prove it wrong.",
        "Spatial and sequence reasoning tests how you track changes in position and fit steps into a required order. Verbal reasoning asks you to spot relationships between words and tell which of two statements actually means the same thing. No job-specific training is needed to answer any of them."],
      ["How your answers suggest jobs",
        "Each correct answer counts towards both your total out of 100 and the score for that skill out of 25. The job suggestion comes from your strongest area, not the total alone. Two people can score the same overall and get different ideas because they got different questions right.",
        "A strong number-and-pattern result points towards trying data analysis. Deduction suggests software quality assurance, where it helps to test the limits of a rule. Spatial and sequence reasoning suggests operations coordination, where the order of tasks matters. Verbal reasoning suggests technical writing, where a small change in wording can make an instruction much clearer.",
        "If two or more areas share the highest score, the quiz gives you several directions to explore. If none shows a clear strength on this run, it won’t force a job match."],
      ["How to read and use your result",
        "The result shows your overall score, how you did in each area, and lets you review all 100 answers. If you missed a question, look for the reason: did you miss a word, make an arithmetic slip, or test the wrong clue? That gives you a clearer next step than the score alone.",
        "Try a small task from the role that interests you. Compare trends in a table, write test cases for a simple form, put a set of tasks into order, or rewrite unclear instructions. Notice which tasks you enjoy as well as which ones you get right. A good career fit also depends on interests, experience, training and the kind of work you want to do day to day."],
      ["Is this an IQ test or a career assessment?",
        "No. These are IQ-style puzzles, but the score is only for this quiz. It isn’t an IQ score, a formal measure of intelligence or a hiring assessment. The suggested jobs are starting points for exploration, not predictions about what you can or can’t do.",
        "If you’re practising for an aptitude test, use this quiz to identify question types you’d like to revisit. Check the official practice material for any assessment you actually plan to take, since its format, timings and scoring may be very different."],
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
