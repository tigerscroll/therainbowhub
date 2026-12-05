// A quiz can stay in data/quizzes without publishing pages or answer data.
export const publishedQuizSlugs = Object.freeze([
  "cambridge",
  "harvard",
  "memory",
  "oxford",
  "years-left",
]);

// Direct-link variants stay out of the catalogue and recommendations.
export const unlistedQuizSlugs = Object.freeze(["years-left2"]);
export const routableQuizSlugs = Object.freeze([...publishedQuizSlugs, ...unlistedQuizSlugs]);
