import fs from 'node:fs';
import assert from 'node:assert/strict';
import {germanYears} from './chapter-locales/years-left-de.mjs';
import {frenchYears} from './chapter-locales/years-left-fr.mjs';
import {additionalYearsQuestions, reviewedYearsQuestionOverrides} from './chapter-locales/years-left-de-fr-100.mjs';
import {yearsInterface, yearsStageTitles} from './chapter-locales/years-left-de-fr-copy.mjs';
import {portugueseYearsQuestions} from './chapter-locales/years-left-pt-100.mjs';
import {portugueseYearsCopy, portugueseYearsStageTitles} from './chapter-locales/years-left-pt-copy.mjs';
import {spanishYearsQuestions} from './chapter-locales/years-left-es-100.mjs';
import {spanishYearsCopy, spanishYearsStageTitles} from './chapter-locales/years-left-es-copy.mjs';
import {arabicYearsQuestions} from './chapter-locales/years-left-ar-100.mjs';
import {arabicYearsCopy, arabicYearsStageTitles} from './chapter-locales/years-left-ar-copy.mjs';
import {italianYearsQuestions, dutchYearsQuestions} from './chapter-locales/years-left-it-nl-100.mjs';
import {italianYearsCopy, italianYearsStageTitles, dutchYearsCopy, dutchYearsStageTitles} from './chapter-locales/years-left-it-nl-copy.mjs';
import {hindiYearsQuestions} from './chapter-locales/years-left-hi-100.mjs';
import {hindiYearsCopy, hindiYearsStageTitles} from './chapter-locales/years-left-hi-copy.mjs';
import {indonesianYearsQuestions} from './chapter-locales/years-left-id-100.mjs';
import {thaiYearsQuestions} from './chapter-locales/years-left-th-100.mjs';
import {additionalYearsCopies, additionalYearsStageTitles} from './chapter-locales/years-left-id-th-copy.mjs';
import {yearsLeftSingleCopy} from './chapter-locales/years-left-single-copy.mjs';
import {baseQuizLocaleText} from '../lib/quiz/localeManifest.mjs';

// Author by stable stage/question/answer IDs, never by the shuffled display
// order. In particular, yl-s10q7 remains the final calibration question.
export function translateYearsLeft(locale, english, manifest) {
  english = baseQuizLocaleText(english);
  assert.ok(['ar', 'de', 'es', 'fr', 'hi', 'id', 'it', 'nl', 'pt', 'th'].includes(locale));
  const reviewed = locale === 'de' ? germanYears : locale === 'fr' ? frenchYears : undefined;
  if (reviewed) assert.equal(reviewed.length, 70);
  const interfaceCopy = {...yearsInterface, ...additionalYearsCopies, ar: arabicYearsCopy, es: spanishYearsCopy, hi: hindiYearsCopy, it: italianYearsCopy, nl: dutchYearsCopy, pt: portugueseYearsCopy}[locale];
  const stageTitles = {...yearsStageTitles, ...additionalYearsStageTitles, ar: arabicYearsStageTitles, es: spanishYearsStageTitles, hi: hindiYearsStageTitles, it: italianYearsStageTitles, nl: dutchYearsStageTitles, pt: portugueseYearsStageTitles}[locale];
  const fullQuestions = {ar: arabicYearsQuestions, es: spanishYearsQuestions, hi: hindiYearsQuestions, id: indonesianYearsQuestions, it: italianYearsQuestions, nl: dutchYearsQuestions, pt: portugueseYearsQuestions, th: thaiYearsQuestions}[locale];
  const copy = {...structuredClone(english), ...structuredClone(interfaceCopy), stages: {}};
  const short = manifest.template === 'single-stage-rewarded-v1' ? yearsLeftSingleCopy[locale] : undefined;
  for (const [stageIndex, stage] of manifest.structure.stages.entries()) {
    const sourceStage = english.stages[stage.id];
    const questions = {};
    // Preserve JSON key parity as well as the manifest's actual display order.
    for (const id of Object.keys(sourceStage.questions)) {
      const match = id.match(/^yl-s(\d+)q(\d+)$/);
      assert.ok(match, id);
      const originalStage = Number(match[1]);
      const heading = interfaceCopy.career.stages[`stage-${originalStage}`].difficulty;
      const number = Number(match[2]);
      const row = fullQuestions ? fullQuestions[id]?.split('|')
        : number <= 7 ? reviewed[(originalStage - 1) * 7 + number - 1] : additionalYearsQuestions[locale][id]?.split('|');
      assert.equal(row?.length, 5, `${locale}/${id}: prompt plus four answers required`);
      const [question, ...answers] = row;
      const overrides = reviewedYearsQuestionOverrides[locale]?.[id] ?? {};
      const logic = manifest.structure.questions[id];
      questions[id] = {
        question: overrides.question ?? question,
        headerLabel: `${{ar: 'نستكشف: ', es: 'EN FOCO: ', hi: 'जाँच का विषय: ', id: 'MENELUSURI: ', th: 'กำลังดู: ', it: 'ESPLORIAMO: ', nl: 'IN BEELD: ', pt: 'EM FOCO: ', de: 'IM FOKUS: ', fr: 'ON EXPLORE : '}[locale]}${heading}`,
        answers: Object.fromEntries(logic.answerIds.map((answerId, i) => {
          let answer = overrides[answerId] ?? answers[i];
          if (locale === 'de' && !overrides[answerId] && question.endsWith('Du…')) answer = `Ich ${answer[0].toLocaleLowerCase('de')}${answer.slice(1)}`;
          if (locale === 'fr' && !overrides[answerId] && question.endsWith('Tu…')) {
            const lower = answer[0].toLocaleLowerCase('fr') + answer.slice(1);
            answer = /^[aeéiou]/i.test(lower) ? `J’${lower}` : `Je ${lower}`;
          }
          assert.ok(answer.trim());
          return [answerId, answer];
        })),
      };
      assert.equal(new Set(Object.values(questions[id].answers)).size, 4, `${locale}/${id}: distinct answers`);
    }
    copy.stages[stage.id] = {title: short?.title ?? stageTitles[stageIndex], questions};
  }
  if (short) {
    copy.landing = {cta: short.cta};
    copy.career.stages = {'stage-1': {...copy.career.stages['stage-10'], preAdCopy: short.ready}};
    copy.about = {
      ...copy.about,
      body: [short.body, ...copy.about.body.split('\n\n').slice(1)].join('\n\n'),
      howToPlay: {...copy.about.howToPlay, steps: [copy.about.howToPlay.steps[0], short.questions, short.result]},
    };
  }
  if (locale === 'fr') {
    // French question/exclamation punctuation stays attached to the preceding
    // word on small screens instead of wrapping onto a line of its own.
    const typography = value => typeof value === 'string' ? value.replace(/ (?=[?!])/g, '\u202f')
      : Array.isArray(value) ? value.map(typography)
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, typography(item)])) : value;
    return typography(copy);
  }
  return copy;
}

if (process.argv[1]?.endsWith('/localize-years-left-de-fr.mjs')) {
  const root = 'data/quizzes/years-left';
  const manifest = JSON.parse(fs.readFileSync(`${root}/quiz.json`, 'utf8'));
  assert.equal(manifest.engine.localeParity, 'independent', 'Legacy authoring script: the shared Years Left journey is edited directly in its locale JSON files.');
  const english = JSON.parse(fs.readFileSync(`${root}/en.json`, 'utf8'));
  for (const locale of ['de', 'fr']) {
    const copy = translateYearsLeft(locale, english, manifest);
    fs.writeFileSync(`${root}/${locale}.json`, JSON.stringify(copy, null, 2) + '\n');
  }
  manifest.activeLocales = [...new Set([...(manifest.activeLocales ?? ['en']), 'de', 'fr'])].sort();
  fs.writeFileSync(`${root}/quiz.json`, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Years Left: German and French enabled with the same questions, IDs and scoring as English.');
}
