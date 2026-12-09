import assert from "node:assert/strict";
import test from "node:test";
import { getDeathClockEdition } from "../../lib/deathClockCopy.ts";
import { deathClockLocales, getDeathClockPath, localizedDeathClockLocales } from "../../lib/deathClockRoutes.ts";
import { clockChoices, clockRhythms, deathClockQuestions, deathClockRounds, deathClockTest, describeClockRhythm } from "../../lib/deathClockTest.ts";
import { intelligenceLocales } from "../../lib/intelligenceRoutes.ts";
import { hasNursePopup } from "../../lib/nursePopup.ts";

test("the Death Clock question bank has ten distinct lifestyle topics and 100 unique questions", () => {
  assert.equal(deathClockRounds.length, 10);
  assert.equal(new Set(deathClockRounds.map(round => round.name)).size, 10);
  const prompts = new Set<string>();
  const checkpointLines = new Set<string>();
  for (const [roundIndex, round] of deathClockRounds.entries()) {
    assert.equal(round.questions.length, 10);
    assert.equal(round.feedback.length, 3);
    for (const line of round.feedback) {
      assert.ok(line.trim());
      checkpointLines.add(line);
    }
    for (const [questionIndex, row] of round.questions.entries()) {
      assert.equal(row.length, 4);
      assert.ok(row.every(text => text.trim()));
      prompts.add(row[0]);
      const choices = clockChoices(row, roundIndex, questionIndex);
      assert.equal(new Set(choices.map(choice => choice.label)).size, 3);
      assert.deepEqual(new Set(choices.map(choice => choice.rhythm)), new Set(clockRhythms));
      for (const choice of choices) assert.equal(choice.label, row[clockRhythms.indexOf(choice.rhythm) + 1]);
    }
  }
  assert.equal(prompts.size, 100);
  assert.equal(checkpointLines.size, 30);
});

test("the live test takes one question per topic and rotates the three answer positions", () => {
  assert.equal(deathClockQuestions.length, 10);
  assert.equal(new Set(deathClockQuestions.map(({prompt}) => prompt)).size, 10);
  assert.deepEqual(deathClockQuestions.map(({topic}) => topic), deathClockRounds.map(round => round.name));
  assert.deepEqual(deathClockQuestions.slice(0, 3).map(({choices}) => choices[0].rhythm), [...clockRhythms]);
  for (const {choices} of deathClockQuestions) {
    assert.deepEqual(new Set(choices.map(choice => choice.rhythm)), new Set(clockRhythms));
    assert.equal(new Set(choices.map(choice => choice.label)).size, 3);
  }
});

test("the profile describes a pattern of choices rather than assigning points", () => {
  assert.equal(describeClockRhythm(["spontaneous", "structured", "spontaneous"]), "spontaneous");
  assert.equal(describeClockRhythm(["structured", "structured", "flexible"]), "structured");
  assert.equal(describeClockRhythm(["spontaneous", "structured"]), "flexible");
});

test("/years has its own copy and uses the same campaign gating as /intelligence", () => {
  assert.equal(deathClockTest.title, "Death Clock Test");
  assert.equal(deathClockTest.subtitle, "How long do you have left?");
  assert.equal(deathClockTest.emoji, "🪦");
  assert.match(deathClockTest.disclaimer, /cannot predict your lifespan/);
  assert.ok(hasNursePopup("?fbclid&utm", "/years"));
  assert.ok(!hasNursePopup("?fbclid", "/years"));
  assert.ok(!hasNursePopup("?utm_source=meta", "/years"));
  assert.ok(!hasNursePopup("?fbclid&utm", "/ru/years"));
  assert.deepEqual(deathClockLocales, intelligenceLocales);
  for (const locale of localizedDeathClockLocales) {
    assert.ok(hasNursePopup("?fbclid&utm", getDeathClockPath(locale)));
    assert.ok(!hasNursePopup("?fbclid", getDeathClockPath(locale)));
  }
});

for (const locale of localizedDeathClockLocales) {
  test(`${locale}: all questions, answer order and profiles are localized`, () => {
    const english = getDeathClockEdition("en");
    const localized = getDeathClockEdition(locale);
    assert.equal(localized.questions.length, english.questions.length);
    assert.notEqual(localized.copy.title, english.copy.title);
    assert.notEqual(localized.copy.disclaimer, english.copy.disclaimer);
    for (const [i, question] of localized.questions.entries()) {
      assert.ok(question.prompt.trim());
      assert.notEqual(question.prompt, english.questions[i].prompt);
      assert.equal(new Set(question.choices.map(option => option.label)).size, 3);
      assert.deepEqual(question.choices.map(option => option.rhythm), english.questions[i].choices.map(option => option.rhythm));
      for (const [j, choice] of question.choices.entries()) {
        assert.ok(choice.label.trim());
        assert.notEqual(choice.label, english.questions[i].choices[j].label);
      }
    }
    assert.equal(new Set(Object.values(localized.profiles).map(profile => profile.age)).size, 3);
  });
}
