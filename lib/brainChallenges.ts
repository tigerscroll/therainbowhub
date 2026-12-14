import { showdowns } from "./brainShowdowns.ts";
import { wordplay } from "./intelligenceWordplay.ts";
import { intelligenceRounds } from "./intelligenceRounds.ts";
import { intelligenceThirdChoices } from "./intelligenceThirdChoices.ts";

export const topics = [
  ["👁️", "Visual Intelligence"],
  ["🧩", "Logical Reasoning"],
  ["🧠", "Memory Test"],
  ["🔢", "Number Sequences"],
  ["🔍", "Pattern Recognition"],
  ["🎯", "Attention to Detail"],
  ["💬", "Verbal Intelligence"],
  ["📐", "Spatial Reasoning"],
  ["💡", "Problem Solving"],
  ["🏆", "Intelligence Showdown"],
] as const;

export const gameTitle = "The Ultimate Intelligence Test";
export const gameDescription =
  "Play seven puzzles at a time. Build your Brain Score, collect achievements and discover your strongest skills.";
export const roundSize = 7;
export const lastRound = 100;
export const topicIndex = (round: number) => (round - 1) % 10;
export const isBoss = (round: number) => round % 10 === 0;

type Value = string | number;
export type Challenge = {
  id: string;
  skill: number;
  prompt: string;
  display?: string;
  study?: string;
  options: string[];
  correct: number;
};

// Version 1: fixed decks. The same question ID always has the same solution on replay.
function randomSource(seed: number) {
  return (count: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * count) / 4294967296);
  };
}
const list = <T>(length: number, make: (n: number) => T) => Array.from({ length }, (_, i) => make(i));
const swap = <T>(row: T[], a: number, b: number) => {
  const copy = row.slice();
  [copy[a], copy[b]] = [copy[b], copy[a]];
  return copy;
};
const draw = (cells: string[], width: number) =>
  list(Math.ceil(cells.length / width), (i) => cells.slice(i * width, (i + 1) * width).join(" ")).join("\n");

function challenge(round: number, position: number): Challenge {
  const level = Math.ceil(round / 10);
  const boss = isBoss(round) ? showdowns[level - 1][position] : null;
  const skill = boss?.[0] ?? topicIndex(round);
  const random = randomSource(Math.imul(round * 17 + position, 0x9e3779b1));
  function shuffled<T>(items: readonly T[]) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = random(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const id = "v1-" + round + "-" + (position + 1);
  const hard = level > 5;
  const variant = (position + 2 * (level - 1)) % 7;
  const n = 3 + Math.floor(level / 2);
  const a = level * 2 + 1;
  const b = level + 2;
  const c = 2 + random(2 + Math.floor(level / 2));
  const digits = shuffled("123456789".split("")).slice(0, n);
  const symbols = shuffled(["●", "▲", "■", "◆", "★", "✚", "○", "△", "□", "◇"]);
  const [x, y, z] = symbols;
  const arrows = ["↑", "→", "↓", "←"];
  const [p, q, r, s] = shuffled([
    "Jess",
    "Mia",
    "Noor",
    "Leo",
    "Kai",
    "Lina",
    "Ash",
    "Joe",
    "Sam",
    "Max",
    "Ivy",
    "Ben",
  ]);
  function ask(
    prompt: string,
    right: Value,
    wrong: Value,
    other: Value,
    display?: string,
    study?: string,
  ): Challenge {
    const order = shuffled([0, 1, 2]);
    return {
      id,
      skill,
      prompt,
      display,
      study,
      correct: order.indexOf(0),
      options: order.map((i) => String([right, wrong, other][i])),
    };
  }
  function number(prompt: string, answer: number, display?: string, study?: string) {
    const delta = answer < 2 ? [1, 2] : shuffled([-1, 1, 2, -2]);
    return ask(prompt, answer, answer + delta[0], answer + delta[1], display, study);
  }
  if (boss) {
    const [, prompt, right, wrong, other, card] = boss;
    return skill === 2
      ? ask(prompt, right, wrong, other, undefined, card)
      : ask(prompt, right, wrong, other, card);
  }
  // Rotate the task itself, not just the values. Each cycle also draws
  // hand-authored questions from the matching specialist collections.
  const collection = [undefined, 3, undefined, 0, 1, 5, undefined, 4, 6][skill];
  const classic = (deck: number, slot: number) => {
    const [question, solution, alternative] = intelligenceRounds[deck].questions[slot];
    return ask(question, solution, alternative, intelligenceThirdChoices.en[deck][slot]);
  };
  if (collection !== undefined && variant === (level + 3) % 7) {
    return classic(collection, (level * 3) % 10);
  }
  if (skill === 8 && variant === (level + 1) % 7) return classic(8, level - 1);
  if (skill === 8 && variant === (level + 6) % 7) return classic(2, level - 1);
  if (skill === 1 && variant === (level + 5) % 7) return classic(7, level - 1);

  if (skill === 0 && level % 2 === 0) {
    const row = symbols.slice(0, n);
    const k = random(n);
    const next = (k + 1) % n;
    const far = (k + 2) % n;
    const visible = row.join(" ");
    const altered = swap(row, k, next);
    switch (variant) {
      case 0:
        return ask(
          `Which shape sits directly under ${row[k]} in the top row?`,
          row[next],
          row[k],
          row[far],
          visible + "\n" + row.slice(1).concat(x).join(" "),
        );
      case 1:
        return ask(
          "Find the only shape that appears twice.",
          row[k],
          row[next],
          row[far],
          shuffled([...row, row[k]]).join(" "),
        );
      case 2:
        return ask(
          "Which strip is the reverse?",
          row.slice().reverse().join(" "),
          visible,
          altered.join(" "),
          visible,
        );
      case 3:
        return ask(
          "One shape has vanished in the second row. Which one?",
          row[k],
          row[next],
          row[far],
          visible + "\n" + shuffled(row.filter((_, i) => i !== k)).join(" "),
        );
      case 4:
        return number(
          "How many shapes have an exact match just below them?",
          n - 2,
          visible + "\n" + altered.join(" "),
        );
      case 5:
        return ask(
          "Which shape is at both ends of the strip?",
          row[k],
          row[next],
          row[far],
          [row[k], ...row.filter((v) => v !== row[k]), row[k]].join(" "),
        );
      case 6:
        return ask(
          "Which two symbols traded places?",
          row[k] + row[next],
          row[k] + row[far],
          row[next] + row[far],
          visible + "\n" + altered.join(" "),
        );
    }
  }
  if (skill === 2 && level % 2 === 0) {
    const codes = shuffled("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")).slice(0, n);
    const line = codes.join(" ");
    const i = random(n - 1);
    const other = (i + 2) % n;
    switch (variant) {
      case 0:
        return ask(
          "Which letter was paired with " + digits[i] + "?",
          codes[i],
          codes[i + 1],
          codes[other],
          undefined,
          codes.map((v, j) => v + digits[j]).join(" "),
        );
      case 1:
        return ask(
          "Which letter was shown twice?",
          codes[i],
          codes[i + 1],
          codes[other],
          undefined,
          shuffled([...codes, codes[i]]).join(" "),
        );
      case 2:
        return ask(
          "Which letter came immediately before " + codes[i + 1] + "?",
          codes[i],
          codes[i + 1],
          codes[other],
          undefined,
          line,
        );
      case 3:
        return ask(
          "Which symbol started the second row?",
          symbols[n],
          symbols[0],
          symbols[n - 1],
          undefined,
          draw(symbols.slice(0, n + 1).concat(symbols.slice(0, n - 1)), n),
        );
      case 4:
        return ask(
          "Which digit was largest?",
          digits.slice().sort().at(-1)!,
          digits.slice().sort()[1],
          digits.slice().sort()[0],
          undefined,
          digits.join(" "),
        );
      case 5:
        return ask(
          "Reverse the letters. Which pair would come first?",
          codes[n - 1] + codes[n - 2],
          codes[n - 2] + codes[n - 1],
          codes[1] + codes[0],
          undefined,
          line,
        );
      case 6:
        return ask(
          "Which letter was in position " + (i + 1) + " from the left?",
          codes[i],
          codes[i + 1],
          codes[other],
          undefined,
          line,
        );
    }
  }
  if (skill === 3 && level % 2 === 0) {
    const next: [string, number[]][] = [
      ["Multiply by a fixed number.", list(6, (i) => b * 3 ** i)],
      [
        "Alternate adding and doubling, starting with addition.",
        [a, a + b, 2 * (a + b), 2 * a + 3 * b, 4 * a + 6 * b, 4 * a + 7 * b],
      ],
      ["Look for consecutive squares.", list(6, (i) => (level + i) ** 2)],
      ["Subtract consecutive whole numbers.", list(6, (i) => 5 * a - (i * (2 * level + i - 1)) / 2)],
      ["Read alternate positions as two separate counting sequences.", [1, a, 2, a + level, 3, a + 2 * level]],
      ["First multiply by 2, then 3, then 4 and so on.", [1, 2, 6, 24, 120, 720].map((t) => t * b)],
      ["Halve each term.", list(6, (i) => a * 2 ** (5 - i))],
    ];
    const [clue, seq] = next[variant];
    const gap = hard ? 3 : 5;
    return number(clue + " What goes in the gap?", seq[gap], seq.map((v, i) => (i === gap ? "?" : v)).join(", "));
  }
  if (skill === 0) {
    const w = 3 + Math.floor(level / 4);
    const len = w * w;
    const cells = (at: (i: number) => string) => draw(list(len, at), w);
    const field = shuffled(list(len, (i) => (i < b ? x : i % 2 ? y : z)));
    const spot = random(len);
    const row = Math.floor(spot / w),
      col = spot % w;
    const where = (start: number) =>
      ask(
        "Where is the " + x + "?",
        start + 1,
        ((start + 1) % w) + 1,
        ((start + 2) % w) + 1,
        cells((i) => (i === spot ? x : symbols[1 + random(hard ? 5 : 1)])),
      );
    switch (variant) {
      case 0:
        return number("How many " + x + " symbols are in the grid?", b, draw(field, w));
      case 1:
        return ask(
          "Which shape sits in the top right corner?",
          field[w - 1],
          ...([x, y, z].filter((t) => t !== field[w - 1]) as [string, string]),
          draw(field, w),
        );
      case 2: {
        const target = symbols.slice(0, n);
        return ask(
          "Which strip matches exactly?",
          target.join(" "),
          swap(target, 0, 1).join(" "),
          swap(target, n - 2, n - 1).join(" "),
          target.join(" "),
        );
      }
      case 3: {
        const rows = list(w, (i) => list(w, (j) => (i === row ? x : j === col ? z : y)));
        return ask(
          "Which row is all the same shape? Count from the top.",
          row + 1,
          ((row + 1) % w) + 1,
          ((row + 2) % w) + 1,
          draw(rows.flat(), w),
        );
      }
      case 4: {
        const box = where(hard ? col : row);
        box.prompt = hard
          ? "Which column contains " + x + "? Count from the left."
          : "Which row contains " + x + "? Count from the top.";
        return box;
      }
      case 5: {
        const direction = random(4);
        const stream = list(w * 2, (i) => arrows[(direction + (i === col ? 1 : 0)) % 4]);
        return ask(
          "Which arrow appears just once?",
          arrows[(direction + 1) % 4],
          arrows[direction],
          arrows[(direction + 2) % 4],
          draw(stream, w),
        );
      }
      case 6: {
        const t = shuffled(list(len, (i) => i));
        const count = hard ? 4 : 2;
        const start = list(len, (i) => symbols[i % 3]);
        const end = start.map((v, i) => (t[i] < count ? symbols[(i + 1) % 3] : v));
        return number(
          "How many tiles differ between the two panels?",
          count,
          list(
            w,
            (i) => start.slice(i * w, i * w + w).join("") + "   " + end.slice(i * w, i * w + w).join(""),
          ).join("\n"),
        );
      }
    }
  }
  if (skill === 1) {
    const [u, v, t] = shuffled(["pearl", "ring", "key", "badge", "coin", "gem", "rose", "bell"]);
    const [one, two, three] = shuffled(["red", "blue", "gold", "green", "black", "pink"]);
    switch (variant) {
      case 0:
        return hard
          ? ask(`${q} finished before ${r} but after ${s}. ${p} beat ${s}. Who was third?`, q, s, p)
          : ask(`${p} ran faster than ${q}. ${q} ran faster than ${r}. Who was fastest?`, p, q, r);
      case 1:
        return hard
          ? ask(
              `All ${one} boxes have locks. No locked box is empty. Box ${a} is empty. What follows?`,
              `It isn’t ${one}`,
              `It is ${two}`,
              "It is locked",
            )
          : ask(
              `A prize is in the ${one}, ${two} or ${three} box. Both the ${one} and ${three} boxes are empty. Where is it?`,
              two,
              one,
              three,
            );
      case 2:
        return hard
          ? ask(
              `${p}, ${q} and ${r} each chose a different item: a ${u}, a ${v} and a ${t}. ${p} took the ${v}. ${q} didn’t take the ${u}. Who took the ${t}?`,
              q,
              r,
              p,
            )
          : ask(`Only ${q} and ${r} have tickets. ${q} stays home. Who can use a ticket to enter?`, r, p, q);
      case 3:
        return hard
          ? ask(
              `The ${one} light is on exactly when the ${two} light is off. The ${two} and ${three} lights match. Only one is on. Which?`,
              one,
              two,
              three,
            )
          : ask(
              `Every ${one} button rings a bell. ${p} pressed a ${one} button. What had to happen?`,
              "A bell rang",
              "A light flashed",
              "A door opened",
            );
      case 4:
        return hard
          ? ask(
              `If ${p} enters, ${q} enters. If ${q} enters, ${r} stays outside. ${r} entered. Who definitely stayed outside?`,
              `${p} and ${q}`,
              `Only ${q}`,
              `Only ${p}`,
            )
          : ask(`${p} is older than ${q} but younger than ${r}. Who is youngest?`, q, p, r);
      case 5:
        return hard
          ? ask(
              `Just one claim is true. ${p}: “${q} won.” ${q}: “${p} won.” ${r}: “${q} didn’t win.” Which of the three cannot have won?`,
              p,
              q,
              r,
            )
          : ask(
              `Exactly one of ${q} and ${r} has the ${v}. ${r} has it. Who definitely doesn’t?`,
              q,
              r,
              "Neither",
            );
      case 6:
        return ask(
          `A code must be ${hard ? "odd" : "even"} and greater than ${a * b}. Which works?`,
          a * b + 2 - ((a * b + (hard ? 1 : 0)) % 2),
          a * b - ((a * b + (hard ? 1 : 0)) % 2),
          a * b + 1 + ((a * b + (hard ? 1 : 0)) % 2),
        );
    }
  }
  if (skill === 2) {
    const words = shuffled([
      "Moon",
      "Lion",
      "Oak",
      "Bird",
      "Gold",
      "Cup",
      "Rain",
      "Sun",
      "Fox",
      "Ship",
      "Rose",
      "Lake",
    ]);
    const i = random(n - 1);
    const index = (pos: number) => digits[(pos + n) % n];
    const study = digits.join("  ");
    switch (variant) {
      case 0:
        return ask(
          `Which digit was ${hard ? "second from the end" : "first"}?`,
          index(hard ? -2 : 0),
          index(-1),
          index(hard ? 0 : 1),
          undefined,
          study,
        );
      case 1:
        return ask(
          "Which word did you see?",
          words[i],
          words[n],
          words[n + 1],
          undefined,
          words.slice(0, n).join(" · "),
        );
      case 2:
        return ask(
          "Which pair appeared side by side in this order?",
          index(i) + index(i + 1),
          index(i + 1) + index(i),
          index(0) + index(2),
          undefined,
          study,
        );
      case 3:
        return ask(
          "Which shape was missing?",
          symbols[n],
          x,
          symbols[n - 1],
          undefined,
          symbols.slice(0, n).join(" "),
        );
      case 4:
        return ask(
          hard ? "Which digit came immediately before " + index(i + 1) + "?" : "Which digit was last?",
          index(hard ? i : -1),
          index(hard ? i + 1 : 0),
          index(hard ? i + 2 : 1),
          undefined,
          study,
        );
      case 5:
        return ask(
          "Which word followed " + words[i] + "?",
          words[i + 1],
          words[i],
          words[(i + 2) % n],
          undefined,
          words.slice(0, n).join(" · "),
        );
      case 6:
        return ask(
          "Which strip did you see?",
          digits.join(""),
          swap(digits, 0, 1).join(""),
          swap(digits, 1, n - 1).join(""),
          undefined,
          study,
        );
    }
  }
  if (skill === 3) {
    const rules: [string, (i: number) => number][] = [
      ["Add the same amount each time.", (i) => a + b * i],
      ["Subtract the same amount each time.", (i) => a + (6 - i) * b],
      [hard ? "Double, then subtract a fixed amount." : "Double each term.", (i) => b * 2 ** i + (hard ? a : 0)],
      ["The jumps grow by one each time.", (i) => a + i * b + (i * (i - 1)) / 2],
      ["Alternate two different jumps.", (i) => a + Math.ceil(i / 2) * b - Math.floor(i / 2) * c],
      ["The jumps double each time.", (i) => a + (b + 1) * (2 ** i - 1)],
      ["Add the previous two terms.", (i) => [a, b, a + b, a + 2 * b, 2 * a + 3 * b, 3 * a + 5 * b][i]],
    ];
    const [rule, term] = rules[variant];
    const gap = hard ? 2 + random(2) : 5;
    return number(rule + " What’s missing?", term(gap), list(6, (i) => (i === gap ? "?" : term(i))).join(", "));
  }
  if (skill === 4) {
    const letter = (i: number) => String.fromCharCode(65 + ((level + i) % 26));
    const k = hard ? 3 + random(3) : 5;
    function series(prompt: string, items: string[], missing: number) {
      const right = items[missing];
      const [wrong, other] = shuffled([...new Set(items.concat(symbols).filter((t) => t !== right))]);
      return ask(prompt, right, wrong, other, items.map((v, i) => (i === missing ? "?" : v)).join(" "));
    }
    switch (variant) {
      case 0:
        return series(
          "Which symbol completes the repeating block?",
          list(9, (i) => symbols[(i + level) % (hard ? 4 : 3)]),
          hard ? 4 : 8,
        );
      case 1: {
        const step = hard ? -1 : 1;
        const arrow = (i: number) => arrows[(level + 8 + step * i) % 4];
        return ask(
          "The arrow turns a quarter turn each time. Which arrow fits?",
          arrow(k),
          arrow(k + 1),
          arrow(k + 2),
          list(level === 5 ? 7 : 6, (i) => (i === k ? "?" : arrow(i))).join(" "),
        );
      }
      case 2:
        return series(
          "Read the symbols in identical pairs. Which is missing?",
          list(8, (i) => symbols[Math.floor(i / 2)]),
          k,
        );
      case 3:
        return ask(
          `Each ${x} becomes ${y} and each ${y} becomes ${z}. Change ${x} ${y} ${x} once, all at the same time.`,
          y + z + y,
          z + y + z,
          z + z + z,
        );
      case 4: {
        const jump = hard ? 3 : 2;
        return ask(
          "Skip the same number of letters each time. What comes next?",
          letter(5 * jump),
          letter(5 * jump - 1),
          letter(5 * jump + 1),
          list(5, (i) => letter(i * jump)).join(" ") + " ?",
        );
      }
      case 5:
        return ask(
          `Every row must have one of each symbol. Fill the blank.`,
          z,
          x,
          y,
          draw([x, z, y, y, x, "?", z, y, x], 3),
        );
      case 6:
        return series("Complete the mirror pattern.", [x, y, z, symbols[3], z, y, x], hard ? 2 : 6);
    }
  }
  if (skill === 5) {
    const code = digits.join("");
    const end = n - 1;
    switch (variant) {
      case 0:
        return ask(
          "Which code matches exactly?",
          code,
          swap(digits, 0, 1).join(""),
          swap(digits, 1, end).join(""),
          code,
        );
      case 1: {
        const strip = shuffled([...digits, ...digits.slice(0, c > n ? n : c)]);
        return number("How many digits occur twice?", Math.min(n, c), strip.join(""));
      }
      case 2:
        return ask(
          `Which digit is immediately to the right of ${digits[end - 1]}?`,
          digits[end],
          digits[end - 1],
          digits[0],
          code,
        );
      case 3:
        return ask(
          "Which digit appears in both codes?",
          digits[1],
          digits[0],
          "0",
          code + " / " + shuffled(["0", digits[1], "0"]).join(""),
        );
      case 4:
        return ask(
          "Which code has its outer digits swapped?",
          swap(digits, 0, end).join(""),
          swap(digits, 0, 1).join(""),
          code,
          code,
        );
      case 5: {
        const changed = random(n - 1) + 1;
        return number(
          "How many positions are different?",
          changed,
          code + "\n" + digits.map((d, i) => (i < changed ? String((Number(d) + 1) % 10) : d)).join(""),
        );
      }
      case 6:
        return ask(
          "Which pair appears side by side in this order?",
          digits[0] + digits[1],
          digits[1] + digits[0],
          digits[0] + digits[end],
          code,
        );
    }
  }
  if (skill === 6) {
    const [prompt, answer, wrong, other] = wordplay[verbalDeck[level - 1][variant] - 1];
    return ask(prompt, answer, wrong, other);
  }
  if (skill === 7) {
    const compass = ["north", "east", "south", "west"];
    const dir = level % 4;
    const turns = 1 + Math.floor(level / 3);
    const place = (i: number) => compass[(dir + 4 + i) % 4];
    const step = 1 + (level % 3);
    switch (variant) {
      case 0:
        return ask(
          `Face ${place(0)}. Turn ${turns * 90}° right${hard ? " and then 90° left" : ""}. Which way do you face?`,
          place(turns - Number(hard)),
          place(turns - Number(hard) + 1),
          place(turns - Number(hard) + 2),
        );
      case 1:
        return number(
          `Move ${a} spaces east, ${b} north and ${level} west. How far east of the start are you?`,
          a - level,
        );
      case 2:
        return ask(
          `A hand points to ${level} on a clock. Move it ${step} quarter turns clockwise. Which number is it on?`,
          ((level + step * 3 - 1) % 12) + 1,
          level,
          ((level + step * 3) % 12) + 1,
        );
      case 3: {
        const holes = 1 + Math.floor((level - 1) / 3);
        return number(
          `Fold a strip of paper in half ${step + 1} times. Punch ${holes} ${holes === 1 ? "hole" : "holes"} through every layer, away from folds. How many holes when opened?`,
          holes * 2 ** (step + 1),
        );
      }
      case 4:
        return number(
          `In a row of ${a + b} tiles, the star is ${b} places from the left, counting the first tile as 1. What number is it from the right?`,
          a + 1,
        );
      case 5:
        return number(
          `A ${b} by ${b} square of tiles loses its outer border, one tile wide. How many tiles remain?`,
          level ** 2,
        );
      case 6: {
        const side = ["top", "right", "bottom", "left"];
        const index = (dir + step) % 4;
        return ask(
          `The dot is at the ${side[dir]} edge. Rotate the square ${step * 90}° clockwise. Where is the dot?`,
          side[index],
          side[(index + 1) % 4],
          side[(index + 2) % 4],
        );
      }
    }
  }
  switch (variant) {
    case 0:
      return number(
        `A taxi has ${b} seats for passengers. What’s the fewest taxis for ${b * c + 1} people?`,
        c + 1,
      );
    case 1:
      return number(
        `${p} buys ${b} tickets at ${c} tokens each and has ${a} left. How many tokens did ${p} start with?`,
        b * c + a,
      );
    case 2:
      return number(
        `A recipe for ${b} people uses ${b * c} eggs. How many eggs for ${a} people at the same rate?`,
        a * c,
      );
    case 3:
      return number(
        `A train leaves at ${8 + level}:${60 - b} and arrives at ${9 + level}:${10 + c}. How many minutes is the trip?`,
        b + 10 + c,
      );
    case 4:
      return number(
        `In a bag are ${a} red and ${b} blue counters. How many must you draw without looking to guarantee a blue one?`,
        a + 1,
      );
    case 5:
      return number(
        `A ${b * 10}-point item is reduced by ${c * 10}%. How many points does it cost now?`,
        b * (10 - c),
      );
    case 6:
      return number(`${b} teams each play every other team once. How many matches are played?`, (b * (b - 1)) / 2);
    default:
      throw new RangeError("Unexpected challenge variant");
  }
}

// Ordered mix of analogies, reversals, hidden words, deductions and language puzzles.
const verbalDeck = [
  [10, 12, 15, 26, 48, 70, 80, 81],
  [11, 32, 18, 23, 34, 55, 60, 43],
  [13, 52, 25, 36, 46, 57, 68, 79],
  [4, 22, 35, 44, 56, 67, 78, 89],
  [1, 14, 28, 37, 50, 65, 72, 83],
  [2, 16, 29, 42, 53, 64, 75, 86],
  [3, 17, 31, 45, 58, 73, 88, 99],
  [5, 19, 30, 49, 66, 84, 95, 108],
  [6, 20, 41, 59, 74, 90, 103, 114],
  [9, 24, 39, 51, 77, 92, 110, 119],
];

export function getBrainRound(round: number): Challenge[] {
  if (!Number.isInteger(round) || round < 1 || round > lastRound) throw new RangeError("Invalid round");
  return list(roundSize, (index) => challenge(round, index));
}
