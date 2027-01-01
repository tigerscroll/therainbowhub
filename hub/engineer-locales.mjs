import { languages } from "../shell/index.mjs";

export const engineerLocales = { ...languages, nl: "Nederlands", hi: "हिन्दी", ar: "العربية" };

export const englishLabels = {
  number: "Question", opening: "Watch a short ad to continue.", final: "Watch a short ad for your results.",
  loading: "Loading…", cancelled: "Ad closed early. Choose an answer to try again.",
  calculating: "Calculating your results…", next: "Next question…", answer: "Your answer",
  correct: "Correct answer", pass: "Pass", retry: "Not yet", threshold: "Pass mark 70%",
  scores: "Your scores", again: "Try again", review: "Answers to review", perfect: "Perfect score!",
};

export function localizeEngineer(lang, data, original, shell) {
  const { labels, navigation, shellLabels, stages, guide, questions, title, description, noscript, careers, example, fields } = data;
  const menu = [...shell.navigation, ...shell.extra, shell.quiz, ...shell.information].map(([, key]) => key);
  menu.push(shell.description);
  const menuMap = new Map(menu.map((key, i) => [key, navigation[i]]));
  if (questions.length !== original.questions.length || stages.length !== original.stages.length ||
      navigation.length !== menu.length || shellLabels.length !== 5 || guide.length < 3 ||
      example.length !== 4 || fields.length !== 3 || fields.some(row => row.length !== 4) ||
      Object.keys(englishLabels).some(key => !labels[key]) ||
      Object.values(data).some(value => !value) || /[<>]/.test(JSON.stringify(data)))
    throw Error("Incomplete engineer translation: " + lang);
  const [[intro, concept], ...instructions] = guide;
  const [caseTitle, problem, reveal, solution] = example;
  const jobs = [["mechanical-engineer", "civil-engineer"], ["electrical-engineer", "software-developer"], ["environmental-engineer", "logistics-planner"]];
  return {
    title, description, noscript, careers, labels, stages,
    guide: `<h2>${title}</h2><p>${concept}</p>
      <aside><h3>${caseTitle}</h3><p>${problem}</p>
        <details><summary>${reveal}</summary><p>${solution}</p></details></aside>
      <h3>${intro}</h3>
      ${fields.map(([heading, text, a, b], i) => `<details><summary>${heading}</summary>
        <p>${text}</p><p><a href="/jobs/${jobs[i][0]}">${a}</a> · <a href="/jobs/${jobs[i][1]}">${b}</a></p></details>`).join("")}
      ${instructions.map(([heading, text]) => `<h3>${heading}</h3><p>${text}</p>`).join("")}`,
    frameOptions: { shellLabels, translate: key => menuMap.get(key) },
    questions: questions.map((row, i) => {
      if (row.length !== 4 || row.some(s => !s.trim())) throw Error(lang + " question " + (i + 1));
      const [prompt, a, b, why] = row;
      return [prompt, [a, b], original.questions[i][2], why];
    }),
  };
}
