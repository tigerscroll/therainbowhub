export const QUIZ_TEMPLATE_CONTRACTS = {
  "twenty-stage-seven-question-interstitial-v1": {
    stageCount: 20,
    questionsPerStage: 7,
    flow: "staged",
    interstitials: true,
  },
  "ten-stage-ten-question-interstitial-v1": {
    stageCount: 10,
    questionsPerStage: 10,
    flow: "staged",
    interstitials: true,
  },
  "ten-stage-eight-question-v1": {
    stageCount: 10,
    questionsPerStage: 8,
    flow: "staged",
  },
  "ten-stage-ten-question-v1": {
    stageCount: 10,
    questionsPerStage: 10,
    flow: "staged",
  },
  "five-stage-six-question-v1": {
    stageCount: 5,
    questionsPerStage: 6,
    flow: "staged",
  },
  "single-stage-rewarded-v1": {
    stageCount: 1,
    questionsPerStage: 10,
    flow: "linear",
  },
  "single-stage-start-rewarded-v1": {
    stageCount: 1,
    questionsPerStage: 10,
    flow: "linear",
    rewardedStages: false,
    rewardedAttempts: 1,
    directResults: true,
  },
  "single-stage-twenty-question-manual-v1": {
    stageCount: 1,
    questionsPerStage: 20,
    flow: "linear",
    advance: "manual",
    hardRefreshQuestions: true,
    nextButtonDisplayAd: true,
    rewardedStart: false,
  },
  "ten-stage-seven-question-v1": {
    stageCount: 10,
    questionsPerStage: 7,
    flow: "staged",
  },
  "five-stage-eight-question-v1": {
    stageCount: 5,
    questionsPerStage: 8,
    flow: "staged",
  },
};

export function quizTemplateContract(template) {
  return QUIZ_TEMPLATE_CONTRACTS[template];
}
