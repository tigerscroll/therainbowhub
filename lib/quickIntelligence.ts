import { englishIntelligenceCopy } from "./intelligenceCopy.ts";
import { puzzleChoices } from "./intelligenceRounds.ts";
import type { IntelligenceQuestion } from "./intelligenceShortQuiz.ts";

export const quickIntelligenceCopy = {
  ...englishIntelligenceCopy,
  adNote: "Watch a short ad to reveal your final IQ score.",
  resultsReady: "See your final IQ score, round breakdown and answer review.",
};

const puzzles: { question: string; display?: string; answer: string; alternatives: string[]; explanation: string }[] = [
  {
    question: "Which code matches this one exactly?",
    display: "K7M-42P",
    answer: "K7M-42P", alternatives: ["K7M-24P", "K7N-42P"],
    explanation: "Check the third character and the order of the digits after the dash. Only K7M-42P matches both.",
  },
  {
    question: "The gaps grow by the same amount each time. What comes next?",
    display: "2, 5, 10, 17, 26, …",
    answer: "37", alternatives: ["35", "39"],
    explanation: "The jumps are 3, 5, 7 and 9. The next jump is 11, so 26 becomes 37.",
  },
  {
    question: "Each shape always has the same value. What is the triangle worth?",
    display: "● + ● = 14;  ● + ▲ = 19",
    answer: "12", alternatives: ["5", "7"],
    explanation: "Two circles make 14, so one is worth 7. That leaves 19 minus 7, or 12, for the triangle.",
  },
  {
    question: "A dot is in the top left corner of a square card. You turn the card clockwise a quarter turn twice. Where is the dot?",
    answer: "Bottom right", alternatives: ["Top right", "Bottom left"],
    explanation: "The first turn moves the dot to the top right. The second moves it to the bottom right.",
  },
  {
    question: "Only one person took the key. Ana says “Ben took it.” Ben says “I didn’t.” Cy says “Ana didn’t.” Only one statement is true. Who took it?",
    answer: "Ana", alternatives: ["Ben", "Cy"],
    explanation: "Ana and Ben contradict each other, so one of them must be telling the truth. Cy must be wrong, which means Ana took the key.",
  },
  {
    question: "A clock takes 6 seconds to strike 4 times. At the same steady pace, how long does it take to strike 7 times?",
    answer: "12 seconds", alternatives: ["10.5 seconds", "14 seconds"],
    explanation: "Four strikes have three gaps, each lasting 2 seconds. Seven strikes have six gaps, so they take 12 seconds.",
  },
  {
    question: "In a race with no ties, Mia finishes ahead of Sol but behind Kai. Jo finishes behind Sol. Who finishes third?",
    answer: "Sol", alternatives: ["Mia", "Jo"],
    explanation: "From first to last, the order is Kai, Mia, Sol, Jo. Sol is third.",
  },
  {
    question: "You toss two fair coins independently. Which outcome is most likely?",
    answer: "One head and one tail", alternatives: ["Two heads", "Two tails"],
    explanation: "The four equally likely outcomes are HH, HT, TH and TT. Two give you one of each, but only one gives you two heads or two tails.",
  },
  {
    question: "Three cups are in a row. A coin starts under the middle cup. Swap the middle and right cups, then the left and middle cups. Where is the coin?",
    answer: "On the right", alternatives: ["On the left", "In the middle"],
    explanation: "The first swap moves the coin to the right. The second swap leaves the right cup untouched.",
  },
  {
    question: "A farm has 12 animals, all chickens or goats. You count 32 legs. How many goats are there?",
    answer: "4", alternatives: ["6", "8"],
    explanation: "Twelve chickens would have 24 legs. Each goat adds two extra legs, so the eight extra legs mean four goats.",
  },
];

type Puzzle = (typeof puzzles)[number];
function q(question: string, answer: string, wrong: string, other: string, explanation: string, display?: string) {
  return {question, answer, alternatives: [wrong, other], explanation, display};
}

const rounds: Puzzle[][] = [
  [
    puzzles[0],
    q("Which group has a different number of dots?", "C", "A", "B", "A and B each have four dots. C has five.", "A ●●●●   B ●●●●   C ●●●●●"),
    q("Which pair is identical?", "P9Q · P9Q", "X8Y · X8V", "T2F · T7F", "The other pairs differ in their last letter or middle digit."),
    q("Which row breaks the alternating pattern?", "○●○○●", "○●○●○", "●○●○●", "The third and fourth circles in the odd row are both hollow."),
    q("Which word contains the same letter three times?", "Banana", "Lemon", "Coconut", "Banana has an A in positions 2, 4 and 6."),
    q("Which code differs from the reference in exactly two places?", "P8R6", "P3R6", "Q8R6", "The second and fourth characters change.", "P3R9"),
    q("Which string reads the same in both directions?", "RACECAR", "RACERAC", "RARCEAR", "R, A and C match from both ends around E."),
  ],
  [
    q("What comes next if the same amount is added each time?", "24", "22", "26", "Add 4 to each number.", "8, 12, 16, 20, …"),
    q("Each number is multiplied by the same factor. What comes next?", "81", "54", "90", "Each term is three times the previous one.", "1, 3, 9, 27, …"),
    puzzles[1],
    q("Two counting patterns are interleaved. What comes next?", "40", "5", "35", "The odd positions count up by one. The even positions go up by ten.", "1, 10, 2, 20, 3, 30, 4, …"),
    q("Each number after the first two uses the same addition rule. What follows?", "34", "29", "32", "Add the previous two terms: 13 + 21 = 34.", "2, 3, 5, 8, 13, 21, …"),
    q("Which shape finishes the repeating group?", "■", "▲", "●", "Each group goes circle, triangle, square.", "● ▲ ■  ● ▲ ■  ● ▲ ?"),
    q("Which letter comes next if you skip one more letter each time?", "P", "O", "Q", "The alphabet positions are 1, 2, 4, 7, 11 and then 16.", "A, B, D, G, K, …"),
  ],
  [
    q("You pass the runner in second place. What position are you in now?", "Second", "First", "Third", "You take the place of the runner you passed."),
    q("A single cut splits a straight rope in two. How many cuts make five pieces without folding or stacking?", "4", "5", "3", "Each cut adds one piece to the original one."),
    q("Two parents have four daughters. Each daughter has the same one brother. How many children are there?", "5", "8", "6", "All four sisters share one brother."),
    q("If yesterday was Thursday, what day is three days after tomorrow?", "Tuesday", "Monday", "Wednesday", "Today is Friday. Count three days forward from Saturday."),
    puzzles[6],
    q("A pond’s lily patch doubles in area daily. It covers the pond on day 30. On which day was it half covered?", "29", "15", "28", "One doubling turns half into the whole pond."),
    q("A drawer holds 8 black socks and 8 white socks. In the dark, how many must you take to guarantee a pair of each colour?", "10", "4", "9", "You might take all eight black socks first. Two more guarantee two white socks as well."),
  ],
  [
    q("Which digit was in the middle?", "8", "2", "4", "The third digit in the five-digit sequence was 8.", "6  2  8  4  1"),
    q("Which shape came immediately after the square?", "Circle", "Triangle", "Diamond", "The square was second, followed by the circle.", "▲  ■  ●  ◆  ▲"),
    q("Which word appeared twice?", "Sun", "Moon", "Star", "Sun was first and fourth.", "Sun · Star · Moon · Sun · Sky"),
    q("Which two digits were next to each other in this order?", "9 then 3", "7 then 9", "2 then 8", "The fourth and fifth digits were 9 and 3.", "7  2  6  9  3  8"),
    q("Swap the first and last letters. What are the first three letters now?", "VKE", "VET", "TKE", "V moves to the front while K and E stay put.", "T  K  E  N  R  V"),
    q("Remove both circles. Which shape is now third from the left?", "Square", "Triangle", "Diamond", "Without the circles the sequence is triangle, diamond, square, triangle.", "●  ▲  ◆  ●  ■  ▲"),
    q("Move the last two digits to the front without reversing them. Which digit is fourth now?", "7", "4", "2", "The new sequence is 2, 9, 4, 7, 1, 6.", "4  7  1  6  2  9"),
  ],
  [
    q("A key is to a lock as a password is to what?", "An account", "A keyboard", "A screen", "A key opens a lock. A password gives access to an account."),
    q("Which number is not a square of a whole number?", "24", "16", "36", "16 is 4 squared and 36 is 6 squared. 24 falls between 16 and 25."),
    puzzles[7],
    q("A square has one corner cut off with a straight cut across two adjacent sides. How many corners remain?", "5", "3", "4", "One corner disappears and two new ones appear."),
    q("A train leaves at 23:45 and arrives 95 minutes later. What time is it?", "01:20", "01:10", "00:40", "15 minutes to midnight leaves 80 minutes on the next day."),
    puzzles[5],
    q("A bag holds 3 red and 2 blue marbles. Draw two randomly without replacement. What is the chance both are blue?", "1 in 10", "1 in 5", "2 in 5", "Multiply 2/5 by 1/4 to get 1/10."),
  ],
  [
    q("Only people with a ticket can enter. Lee entered. What must be true?", "Lee had a ticket", "Lee paid for a ticket", "Lee entered alone", "A ticket was necessary, but it might have been free."),
    q("The missing book is not red or blue. It is either blue or striped. What must it be?", "Striped", "Green", "Plain", "With blue ruled out, striped is the only possibility."),
    q("A vase broke after 2 pm but before 3 pm. Only one person was there at a time. Who could have seen it break?", "Max: 2:15–2:45", "Ali: 1:00–2:00", "Sam: 3:00–4:00", "Only Max was there during the possible time window."),
    q("A box holds one item. It rattles if it holds a coin. It does not rattle. What follows?", "It is not a coin", "It is a ring", "It is empty", "A coin would make a sound, but nothing identifies the actual item."),
    q("No birds in a garden are white. Some animals in the garden are white. What follows?", "Some animals are not birds", "There are no birds", "All birds are black", "The white animals cannot be birds."),
    q("If it rains, the game moves indoors. If the game moves indoors, the hall opens. The hall stayed shut. What follows?", "It did not rain", "It rained", "The game was cancelled", "Rain would have forced the hall to open. A shut hall rules out rain."),
    puzzles[4],
  ],
  [
    puzzles[3],
    q("A wheel has a mark at 2 o’clock. Where is it after three quarters of a turn clockwise?", "11 o’clock", "5 o’clock", "8 o’clock", "Three quarters is nine hour marks. Count nine forward from 2."),
    q("A cube has red on top, blue in front and green on the right. Tip it towards you so red faces you. Which colour stays on the right?", "Green", "Blue", "Red", "Rolling forwards rotates the right face in place."),
    q("Reflect an arrow pointing up and right across a horizontal line. Where does it point?", "Down and right", "Up and left", "Down and left", "A horizontal reflection flips up and down but preserves left and right."),
    q("A 3 × 3 × 3 cube is painted on every outside face and cut into 27 unit cubes. How many have exactly three painted faces?", "8", "12", "6", "Only the eight corner cubes have three exposed faces."),
    q("A square sheet is folded in half twice, once each way. Punch one hole through all layers away from any fold. How many holes appear when unfolded?", "4", "2", "8", "Each fold doubles the number of layers. Two folds make four layers."),
    q("A cube is built from 64 identical smaller cubes. Remove its entire outer layer. How many cubes remain?", "8", "16", "4", "A 4 by 4 by 4 cube loses one layer on each side, leaving a 2 by 2 by 2 core."),
  ],
  [
    q("In a code, CAT becomes ECV. Shift every letter forward by the same amount. What does DOG become?", "FQI", "EPH", "FOI", "Shift each letter forward two places: D to F, O to Q and G to I."),
    q("A code swaps each adjacent pair of letters, starting at the left. How is PLANET written?", "LPNATE", "LPNAET", "TENALP", "PL, AN and ET reverse to LP, NA and TE."),
    q("In this code, A = 1, B = 2 and so on. Which word has a total of 26?", "CAT", "HEN", "BAT", "C + A + T gives 3 + 1 + 20."),
    q("Each letter maps to a different digit. If MAP is 381 and MAD is 385, what is PAD?", "185", "183", "815", "P is 1, A is 8 and D is 5."),
    q("Each symbol in a code stands for a word. ‘lo ti’ means ‘red hat’ and ‘ti ma’ means ‘hat box’. What means ‘red box’?", "lo ma", "ti lo", "ma ti", "The shared word hat must be ti. That leaves lo for red and ma for box."),
    q("How many times does 7 appear?", "5", "4", "6", "The groups contain 1, 2, 0 and 2 sevens.", "172  773  219  767"),
    q("How many complete pairs of identical neighbours are there?", "3", "2", "4", "The pairs are AA, CC and EE.", "AABCCDEEFG"),
  ],
  [
    q("Two squares balance six circles. How many circles balance three squares?", "9", "8", "12", "Each square weighs three circles."),
    puzzles[2],
    q("A star plus a moon is 13. The star is 5 more than the moon. What is the star?", "9", "8", "4", "Remove the extra 5 to leave two moons worth 8. The star is 4 + 5."),
    q("A positive triangle multiplied by itself gives 25. A circle times the triangle gives 35. What is the circle plus the triangle?", "12", "10", "14", "The triangle is 5 and the circle is 7."),
    q("Two apples and a pear cost 11. One apple and two pears cost 13. How much is a pear?", "5", "3", "4", "Swapping one apple for a pear adds 2. Three apples cost 9, so a pear costs 5."),
    q("Which two-digit number equals four times the sum of its digits?", "36", "42", "48", "3 + 6 is 9, and 4 times 9 is 36."),
    q("A + B = 8, B + C = 12 and A + C = 10. What is A × C?", "21", "24", "35", "The total of A, B and C is 15. A is 3 and C is 7."),
  ],
  [
    puzzles[8],
    q("Roll two fair six-sided dice. Which total is most likely?", "7", "6", "9", "Six pairs total 7, five total 6 and four total 9."),
    q("A two-digit number has digits that add to 11. Reversing its digits makes it 27 larger. What is the original number?", "47", "38", "74", "The digits differ by 3 and add to 11. Reversing 47 gives 74, an increase of 27."),
    q("A notebook and pen cost 110 cents together. The notebook costs 100 cents more than the pen. What does the pen cost?", "5 cents", "10 cents", "15 cents", "Remove the 100-cent difference. The remaining 10 cents represent two pens."),
    q("How many squares of all sizes are in a 3 × 3 square grid?", "14", "13", "15", "Count nine small squares, four 2 × 2 squares and one large square."),
    q("One of nine coins is heavier. Using a balance scale, how few weighings guarantee you find it?", "2", "3", "4", "Weigh three against three. The heavier group, or the unweighed group if equal, contains the coin. Compare two of those three."),
    puzzles[9],
  ],
];

export const iqStages = [
  ["🔍", "Eagle Eyes", "Spot the detail that doesn’t fit."],
  ["🔢", "Pattern Recognition", "Can you find the rule behind each sequence?"],
  ["💡", "Common Sense", "Look twice before you trust the obvious answer."],
  ["🧠", "Working Memory", "Hold a sequence in mind while changing it."],
  ["🏆", "Brain Checkpoint", "Switch between shapes, words and numbers."],
  ["🕵️", "Detective Thinking", "Follow the clues. Only one answer fits."],
  ["🧊", "Spatial Reasoning", "Picture a path, a fold or a hidden layer."],
  ["🔐", "Code Breaker", "Decode the clues hidden in letters and numbers."],
  ["🧮", "Maths Logic", "Find the hidden values of symbols and objects."],
  ["👑", "Ultimate Challenge", "Seven final puzzles. Put it all together."],
] as const;

// Zero-based correct positions. Each round uses all three buttons and the order survives reloads.
const positions = [
  "1002120", "0210211", "2102021", "0120102", "1201210", "2120102", "2010012", "0112012", "2012201", "1202010"
];

export const quickIntelligenceQuestions = rounds.flatMap((round, stage) =>
  round.map(({question, display, answer, alternatives, explanation}, index) => ({
    category: iqStages[stage][1],
    prompt: display ? `${question} ${display}` : question,
    presentation: {question, display},
    choices: puzzleChoices([question, answer, alternatives[0]], 0, Number(positions[stage][index]) + (index % 2) * 3, alternatives[1]),
    explanation,
  } satisfies IntelligenceQuestion))
);
