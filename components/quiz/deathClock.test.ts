import assert from "node:assert/strict";
import test from "node:test";
import { clockChoices, clockRhythms, deathClockRounds, deathClockTest, describeClockRhythm } from "../../lib/deathClockTest.ts";
import { hasNursePopup } from "../../lib/nursePopup.ts";

test("the Death Clock has ten distinct lifestyle rounds and 100 unique questions", () => {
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
  assert.ok(!hasNursePopup("?fbclid&utm", "/fr/years"));
});
