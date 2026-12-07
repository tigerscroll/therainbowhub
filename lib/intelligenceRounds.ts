// These are worldwide English prompts. Keep codes and mathematical relationships
// intact in translation, and isolate ordered number strings in RTL layouts.
// The correct choice is first in each source row, never in a fixed display position.
type Puzzle = readonly [prompt: string, correct: string, distractor: string];
export type IntelligenceRound = { category: string; questions: readonly Puzzle[] };

export const intelligenceRounds = [
  { category: "Number Patterns", questions: [
    ["Keep adding consecutive odd numbers: 2, 5, 10, 17, …", "26", "24"],
    ["Double and subtract 1 each time: 3, 5, 9, 17, …", "33", "31"],
    ["Alternate +4 and −1: 8, 12, 11, 15, 14, …", "18", "17"],
    ["Start at 2³ and list consecutive cubes: 8, 27, 64, …", "125", "81"],
    ["Halve each term: 96, 48, 24, 12, …", "6", "4"],
    ["Add the last two numbers: 2, 3, 5, 8, 13, …", "21", "18"],
    ["The jumps rise by 10: 10, 20, 40, 70, …", "110", "100"],
    ["Alternate ×2 and +3: 4, 8, 11, 22, …", "25", "24"],
    ["Subtract consecutive integers: 30, 29, 27, 24, 20, …", "15", "14"],
    ["Which number breaks the multiples-of-7 pattern?", "43", "14"],
  ] },
  { category: "Symbol Logic", questions: [
    ["Circles become squares and squares become triangles. Apply the rules once, at the same time. What does a circle become?", "Square", "Triangle"],
    ["A circle is worth 2 points and a star is worth 5. What are two circles and a star worth together?", "9", "7"],
    ["A triangle opens a door and a square closes it. Use a triangle, a square, then a triangle. How does the door end up?", "Open", "Closed"],
    ["A valid pair contains one circle and one shape with corners. Which pair is valid?", "Circle and triangle", "Square and triangle"],
    ["A circle means keep, and a square means remove. Three items are marked circle, square, circle. Which items do you keep?", "First and third", "First and second"],
    ["A diamond must come immediately after a star. Which sequence follows the rule?", "Circle, star, diamond", "Star, circle, diamond"],
    ["Two identical triangle tiles balance one square tile. How many of those triangles balance two identical square tiles?", "4", "3"],
    ["A circle moves a robot one step forward. A square moves it two steps back. It follows circle, circle, square. Where does it stop?", "Where it started", "One step ahead of where it started"],
    ["An empty circle switches a light to its opposite state. A filled circle does nothing. The light starts on. Use empty, filled, empty. How does it end?", "On", "Off"],
    ["A sequence must do exactly one of these: start with a circle or end with a square. Which one works?", "Circle, star, triangle", "Circle, star, square"],
  ] },
  { category: "Mental Maths", questions: [
    ["What is 15% of 80?", "12", "8"],
    ["What is 19 × 5?", "95", "85"],
    ["What is 144 ÷ 12?", "12", "11"],
    ["What is three quarters of 48?", "36", "24"],
    ["What is 37 + 48 − 19?", "66", "56"],
    ["What is 2.5 × 6?", "15", "12"],
    ["What is 7 + 3 × 4?", "19", "21"],
    ["What is 101² − 100²?", "201", "1"],
    ["What number is 40% of 35?", "14", "12"],
    ["What is 84 ÷ 7 + 13?", "25", "24"],
  ] },
  { category: "Detective Logic", questions: [
    ["Every red token is round. This token is square. What must be true?", "It isn’t red.", "It’s blue."],
    ["Either Sam or Alex took the last piece of fruit, but not both. Alex did not take it. Who did?", "Sam", "Alex"],
    ["If the alarm is armed, the light blinks. The light isn’t blinking. What follows?", "The alarm isn’t armed.", "The alarm is armed."],
    ["Only badge holders can enter. Jules has a badge. Does that alone prove Jules can enter?", "No, other rules could apply.", "Yes, a badge guarantees entry."],
    ["All pears in a basket are green. Some green fruit in it is sour. Must any pear be sour?", "No, the sour fruit could all be something else.", "Yes, at least one pear must be sour."],
    ["Cards 1, 2 and 3 show a circle, a star and a moon, one each. The circle is not on card 1 or 2. Which card shows it?", "Card 3", "Card 1"],
    ["The lock opens only if both switches are up. One is down. What can you conclude?", "The lock can’t open.", "The other switch is down."],
    ["Exactly one light is on. The red light is on. What about the blue light?", "It’s off.", "It’s on."],
    ["A mug holds tea, coffee or water. It isn’t tea. It isn’t water. What’s in it?", "Coffee", "Tea"],
    ["No triangles in this set are blue. A shape from the set is blue. What do you know?", "It isn’t a triangle.", "It’s a square."],
  ] },
  { category: "Spatial Reasoning", questions: [
    ["An arrow points up. Rotate it a quarter-turn clockwise. Where does it point?", "Right", "Left"],
    ["You face west and make a quarter-turn to your left. Which way do you face?", "South", "North"],
    ["A dot is in the top-left corner of a square. Rotate the square half a turn. Where is the dot?", "Bottom right", "Top right"],
    ["On a map with north at the top, swap left and right without moving top or bottom. Where does northeast go?", "Northwest", "Southeast"],
    ["How many edges meet at one corner of a cube?", "3", "2"],
    ["Starting in the centre, move 2 squares right, 1 up and 1 left. Where are you?", "1 right and 1 up", "1 left and 1 up"],
    ["On a 12-hour clock, a hand points to 3. Turn it a quarter-turn counterclockwise. Where does it point now?", "12", "6"],
    ["A rectangle is wider than it is tall. Which rotation makes it taller than it is wide?", "90°", "0°"],
    ["How many unit squares are on the outside boundary of a filled 3 × 3 grid?", "8", "4"],
    ["How many faces of a cube share an edge with its top face?", "4", "3"],
  ] },
  { category: "Spot the Detail", questions: [
    ["Which code matches 75924 exactly?", "75924", "75294"],
    ["How many times does the digit 3 appear in 3831338?", "4", "2"],
    ["Which pair contains two identical codes?", "6958 and 6958", "6958 and 6985"],
    ["Which code contains a zero but no six?", "4028", "4628"],
    ["Which group has exactly two stars?", "Circle, star, circle, star", "Star, circle, circle, circle"],
    ["What is the third digit from the right in 582641?", "6", "2"],
    ["Swap the two middle digits of 5821 without moving the outer digits. What do you get?", "5281", "2851"],
    ["What is the longest run of consecutive 7s in the code 71777717?", "4", "2"],
    ["Which code starts and ends with the same digit?", "82498", "82497"],
    ["Which item appears twice: a ring, a key, a coin, a pin, a key?", "Key", "Ring"],
  ] },
  { category: "Everyday Reasoning", questions: [
    ["A meeting starts at 14:35 and lasts 50 minutes. When does it end?", "15:25", "15:15"],
    ["A recipe for 4 needs 300 g of rice. How much for 6 at the same proportions?", "450 g", "350 g"],
    ["Which pack costs fewer credits per item?", "8 items for 6 credits", "6 items for 5 credits"],
    ["A handheld light needs two batteries. With seven batteries, how many lights can you power?", "3", "2"],
    ["A train leaves at 10:05. It takes 12 minutes to walk to the station. What’s the latest you can leave to arrive at 10:00?", "9:48", "9:43"],
    ["A 20-litre container is already three quarters full. How many more litres fit?", "5", "4"],
    ["Each sheet holds 6 stickers. How many sheets do you need for 25 stickers?", "5", "4"],
    ["You need at least 2 metres of ribbon. Which length is enough?", "205 cm", "185 cm"],
    ["You have 30 credits. You spend 9 credits each on two items and 6 on another. How many credits are left?", "6", "4"],
    ["An elevator can carry up to 8 people. There are 5 inside. How many more can it carry?", "3", "2"],
  ] },
  { category: "Order & Sequence", questions: [
    ["Ravi comes before Kim, and Kim before Noor. Who is last?", "Noor", "Ravi"],
    ["A box is heavier than a bag but lighter than a crate. Which item is heaviest?", "Crate", "Box"],
    ["Five taps sound in order: soft, loud, soft, soft, loud. Which two taps were loud?", "Second and fifth", "Second and fourth"],
    ["A bus visits stops 8, 7, 6 and 5 in that order. Which stop comes just before stop 6?", "Stop 7", "Stop 5"],
    ["Which decimal is second smallest: 0.09, 0.19, 0.21, 0.12?", "0.12", "0.09"],
    ["Green is above blue; orange is below blue. Which colour is in the middle?", "Blue", "Green"],
    ["You overtake the runner in second place. What place are you in now?", "Second", "First"],
    ["Reverse this list: 3, 8, 1, 5, 2. What is second in the new order?", "5", "8"],
    ["Four people are in line: Jo, Vic, Lee, Ada. Jo leaves and Bo joins at the end. Who is third now?", "Ada", "Lee"],
    ["Put one quarter, one half, three quarters and one third in order from smallest to largest. Which is second?", "One third", "One quarter"],
  ] },
  { category: "Chance & Probability", questions: [
    ["A fair die numbered 1 to 6 is rolled once. What is the chance of rolling a 6?", "1 in 6", "1 in 3"],
    ["A fair coin has a star on one side and a circle on the other. It lands star-side up twice. What is the chance the next flip lands star-side up?", "1 in 2", "1 in 4"],
    ["A bag has 3 green and 1 red marble. What is the chance of drawing red on the first pick?", "1 in 4", "1 in 3"],
    ["Roll two dice, each numbered 1 to 6, and add the results. Which total is impossible?", "13", "2"],
    ["A fair coin has one side marked 1 and the other marked 2. Flip it twice. What is the chance that both flips show 2?", "1 in 4", "1 in 2"],
    ["A fair spinner has 8 equal spaces. 5 are blue. What’s the chance it lands anywhere but blue?", "3 in 8", "5 in 8"],
    ["Which chance is greatest?", "2 in 3", "1 in 2"],
    ["Pick one card at random from four cards numbered 1, 2, 3 and 4. What is the chance of picking an even number?", "1 in 2", "1 in 4"],
    ["A bag has 2 black socks and 2 white socks. What is the fewest you must draw without looking to guarantee two of the same colour?", "3", "2"],
    ["A box has 2 red and 2 blue tokens. Remove one red token, then pick at random. What is the chance of picking blue?", "2 in 3", "1 in 3"],
  ] },
  { category: "Working Memory", questions: [
    ["Start with 4–7–2–9. Move the last digit to the front. What do you get?", "9–4–7–2", "9–7–2–4"],
    ["Start with moon, leaf, star, sun. Remove the second item, then reverse the rest.", "Sun, star, moon", "Sun, leaf, moon"],
    ["Start with 6. Add 4, double the result, then subtract 3.", "17", "14"],
    ["Start with star, circle, square, triangle, diamond. Keep every other item, starting with the first.", "Star, square, diamond", "Circle, triangle"],
    ["In 2–5–8–1, swap the first two digits, then the last two.", "5–2–1–8", "2–5–1–8"],
    ["Start with 3–1–5. Add 1 to each digit, then reverse their order.", "6–2–4", "4–2–6"],
    ["Start with 20. Halve it, add 6, then halve the result.", "8", "6"],
    ["Start with red, blue, green. Move the first colour to the end, then drop the middle one.", "Blue, red", "Red, blue"],
    ["Take 7–3–6–2. Add the two outside digits, then subtract the smaller of the two inside digits.", "6", "3"],
    ["Start with 3–5–6–8. Move the second digit to the end, then reverse all four.", "5–8–6–3", "8–6–5–3"],
  ] },
] as const satisfies readonly IntelligenceRound[];

export const CORRECT_PUZZLE_CHOICE_ID = "a1";
export type PuzzleChoiceId = typeof CORRECT_PUZZLE_CHOICE_ID | "a2" | "a3";

export function puzzleChoiceLabel(puzzle: Puzzle, id: PuzzleChoiceId, thirdChoice: string) {
  return id === "a3" ? thirdChoice : puzzle[id === CORRECT_PUZZLE_CHOICE_ID ? 1 : 2];
}

export function puzzleChoices(puzzle: Puzzle, round: number, question: number, thirdChoice: string) {
  const correct = { id: CORRECT_PUZZLE_CHOICE_ID, label: puzzle[1] } as const;
  const distractor = { id: "a2", label: puzzle[2] } as const;
  const extra = { id: "a3", label: thirdChoice } as const;
  const orders = [
    [correct, distractor, extra], [extra, correct, distractor], [distractor, extra, correct],
    [correct, extra, distractor], [distractor, correct, extra], [extra, distractor, correct],
  ];
  return orders[(question + round * 4) % orders.length];
}
