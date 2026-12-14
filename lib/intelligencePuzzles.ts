import { puzzleChoices } from "./intelligenceRounds.ts";
import type { IntelligenceQuestion } from "./intelligenceShortQuiz.ts";
import { careerAreas } from "./intelligenceCareer.ts";
import { wordplay } from "./intelligenceWordplay.ts";

type Area = keyof typeof careerAreas;
type Value = string | number;

// A seeded stream keeps a saved round identical even after a hard refresh.
function randomSource(seed: number) {
  return (size: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * size);
  };
}

export function roundPuzzles(round: number, level: number, seed: number) {
  const random = randomSource(seed ^ Math.imul(round, 0x9e3779b1));
  function shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = random(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const theme = (round - 1) % 10;
  const lead = theme === 9 ? random(9) : theme;
  // Alternate pools, and keep code matching and digit shuffles apart.
  const pool = round % 2 ? [0,2,4,6,10,12,14] : [8,1,3,5,7,11,13];
  const adjacent = [lead, (theme+1)%10, (theme+9)%10];
  const allowed = pool.filter(k => !adjacent.includes(k) && !([0,8].includes(lead) && [0,8].includes(k)));
  const mix = [lead, ...shuffle(allowed).slice(0,5)];
  const wordSlot = 1 + random(6);
  mix.splice(wordSlot,0,9);
  return function makePuzzle(index: number, retry = 0): IntelligenceQuestion {
    const kind = mix[index];
    // Rotate the operation over seven rounds. Switch if its small pool is exhausted.
    const variant = (round * 3 + kind * 2 + seed % 7 + Math.floor(retry / 5)) % 7;
    const size = level * 4;
    const a = 3 + random(size + 3);
    const b = 2 + random(size);
    const c = 2 + random(level + 2);
    const code = shuffle("123456789".split("")).slice(0, level + 3);
    const last = code.length - 1;
    function puzzle(area: Area, question: string, right: Value, wrong: Value, other: Value, display?: string) {
      const prompt = display ? question + " " + display : question;
      return {
        category: careerAreas[area].label,
        prompt, presentation: {question, display},
        choices: puzzleChoices([prompt, String(right), String(wrong)], round, random(6), String(other)),
      };
    }
    function number(question: string, answer: number, display?: string, offset = 1) {
      const spread = offset + 1 + random(3);
      const direction = random(3);
      const low = answer - offset;
      if (direction === 0 || low < 0) return puzzle("numerical", question, answer, answer+spread, answer+offset, display);
      const other = direction === 1 && answer >= spread ? answer - spread : answer + offset;
      return puzzle("numerical", question, answer, low, other, display);
    }
    if (kind === 9) {
      const [prompt, right, wrong, other] = wordplay[(seed % wordplay.length + (round - 1) * 37) % wordplay.length];
      return puzzle("verbal", prompt, right, wrong, other);
    }
    if (kind === 0) {
      const i = random(last);
      const j = i + 1;
      const swap = (x: number, y: number) => {
        const copy = [...code];
        [copy[x], copy[y]] = [copy[y], copy[x]];
        return copy.join("");
      };
      const shown = code.join("");
      const pair = code[i] + code[j];
      switch (variant) {
        case 0: return puzzle("logical", "Which code is an exact match?", shown, swap(i,j), swap(0,last), shown);
        case 1: return puzzle("logical", "Which pair appears side by side in this order?", pair, code[j]+code[i], code[0]+code[last], shown);
        case 2: return puzzle("logical", `Which digit comes directly after ${code[i]}?`, code[j], code[i], code[(j+1)%code.length], shown);
        case 3: return puzzle("logical", "Which code has only the first and last digits swapped?", swap(0,last), swap(i,j), shown, shown);
        case 4: return puzzle("logical", `Which digit is ${j} ${j === 1 ? "place" : "places"} to the right of the first digit?`, code[j], code[i], code[(j+1)%code.length], shown);
        case 5: return puzzle("logical", "Which digit is in both codes?", code[i], code[j], "0", shown + " / " + shuffle(["0",code[i],"0"]).join(""));
        default: {
          const changed = 1 + random(last);
          return number("How many positions have changed?", changed, shown + " / " + "0".repeat(changed) + shown.slice(changed));
        }
      }
    }
    if (kind === 1) {
      const rules = [
        ["Add the same amount each time.", (n: number) => a+n*b],
        ["The jumps grow by one each time.", (n: number) => a+n*b+n*(n-1)/2],
        ["Subtract the same amount each time.", (n: number) => a+(6-n)*b],
        ["Alternate two jumps.", (n: number) => a+n*b+Math.floor(n/2)*c],
        ["Double, then add the same amount each time.", (n: number) => (a+b)*2**n-b],
        ["Add consecutive even numbers.", (n: number) => a+n*(2*b+n-1)],
        ["The jumps double each time.", (n: number) => a+(2**n-1)*b],
      ] as const;
      const [rule, term] = rules[variant];
      const missing = level >= 3 ? 1+random(3) : 4;
      return number(rule+" Which number is missing?", term(missing), [0,1,2,3,4].map(n => n === missing ? "?" : term(n)).join(", "), c);
    }
    if (kind === 2) {
      const key = `▲ = ${a}, ● = ${b}`;
      const operations: [string,number][] = [
        ["▲ + ● + ▲", 2*a+b], ["▲ × ●", a*b], [`${c} × ▲ + ●`, c*a+b],
        ["▲ × (● + 1)", a*(b+1)], ["▲ + ● × ●", a+b*b],
        [`(▲ + ●) × ${c}`, (a+b)*c], ["▲ × ▲ + ●", a*a+b],
      ];
      const [expr, result] = operations[variant];
      const bonus = level > 2 ? " + ▲" : "";
      return number("What is "+expr+bonus+"?", result+(bonus ? a : 0), key, c);
    }
    if (kind === 3) {
      const compass = ["north","east","south","west"];
      const start = random(4);
      const turn = (variant % 2 ? -1 : 1) * (1+random(3));
      const back = 1+random(3);
      if (variant < 3) {
        const end = (start+turn+(level > 1 ? back : 0)+4)%4;
        const extra = level > 1 ? `, then ${back*90}° right` : "";
        return puzzle("spatial", `Walk ${a} steps ${compass[start]}. Turn ${Math.abs(turn)*90}° ${turn<0?"left":"right"}${extra}. Which way are you facing?`, compass[end], compass[(end+1)%4], compass[(end+3)%4]);
      }
      const x = a+b;
      const y = a+c;
      const dx = variant % 2 ? -b : b;
      const dy = variant < 5 ? -c : c;
      const pos = (u:number, v:number) => `(${u}, ${v})`;
      return puzzle("spatial", `Start at ${pos(x,y)}. Move ${b} ${dx<0?"left":"right"} and ${c} ${dy<0?"down":"up"}. Right adds to x, up adds to y. Where are you?`, pos(x+dx,y+dy), pos(x-dx,y+dy), pos(x+dx,y-dy));
    }
    if (kind === 4) {
      const [x,y,z,w] = shuffle(["Sam","Ivy","Ben","Kai","Noor","Ada","Leo","Ari","Jo","Max","Luz","Kim"]);
      const [first,second,third] = shuffle(["ruby","jade stone","diamond","pearl","garnet","sapphire"]);
      if (variant < 2) {
        const extra = level > 2 ? ` ${w} arrived after ${z}.` : "";
        return puzzle("logical", `${y} arrived before ${z}.${extra} ${x} arrived before ${y}. Who arrived ${variant?"second":"first"}?`, variant ? y : x, variant ? x : y, z);
      }
      if (variant < 4) {
        const q = `${x}, ${y} and ${z} each took a different gem: a ${first}, a ${second} and a ${third}. ${y} took the ${second}. ${x} didn’t take the ${first}.`;
        return puzzle("logical", q+` Who took the ${variant===2?first:third}?`, variant===2?z:x, y, variant===2?x:z);
      }
      if (variant === 4) return puzzle("verbal", `“Only guests with a ${first} can enter.” ${x} entered. What must be true?`, `${x} has a ${first}`, "All guests entered", `${x} has no ${first}`);
      if (variant === 5) return puzzle("verbal", `${x} says: “Not every box contains a ${first}.” What does that mean?`, `At least one box has no ${first}`, "Every box is empty", `Exactly one box has a ${first}`);
      return puzzle("logical", `A safe opens with a code greater than ${a*b}, less than ${a*b+2*c}, and divisible by ${c}. Which of these works?`, (Math.floor(a*b/c)+1)*c, Math.floor(a*b/c)*c, (Math.ceil(a*b/c)+2)*c);
    }
    if (kind === 5) {
      const minutes = a*5+b;
      const time = (m:number) => Math.floor(m/60)+":"+String(m%60).padStart(2,"0");
      switch (variant) {
        case 0: return number(`A train leaves at ${time(480+minutes)} and arrives at ${time(480+minutes+b*c)}. How many minutes is the trip?`, b*c, undefined, 5);
        case 1: return number(`${a} boxes hold ${a*b} apples in total. At the same rate, how many apples fit in ${a+c} boxes?`, (a+c)*b);
        case 2: return number(`You have ${a*b+c} tokens. Tickets cost ${b} tokens each. How many tokens remain after buying ${a} tickets?`, c);
        case 3: return number(`A recipe for ${b} people needs ${b*c} eggs. How many eggs for ${a} people at the same rate?`, a*c);
        case 4: return number(`A bus comes every ${b} minutes. The first is at ${time(420+a)}. How many minutes after that is bus number ${c+1}?`, b*c, undefined, b);
        case 5: return number(`${a} friends share ${a*(b+c)} stickers equally. Each gives away ${c}. How many does each keep?`, b);
        default: return number(`A film lasts ${minutes} minutes. You’ve watched ${b} minutes. How many are left?`, minutes-b);
      }
    }
    if (kind === 6) {
      const n = a+b+c;
      switch (variant) {
        case 0: return number(`You’re number ${a} from the front of a queue of ${n}. What’s your position from the back?`, n-a+1);
        case 1: return number(`A runner is ${a} places behind the leader and ${b} places ahead of the last runner. How many runners are there?`, a+b+1);
        case 2: return number(`You start in position ${a+b}. You pass ${a} runners and ${c} others pass you. What position are you in?`, b+c);
        case 3: return number(`There are ${n} chairs. Seats ${a} through ${a+b} are taken, including both ends. How many are free?`, n-b-1);
        case 4: return number(`In a queue of ${n}, you have ${b} people ahead. How many are behind you?`, n-b-1);
        case 5: return number(`A file is number ${a} from the left and number ${b} from the right. How many files are in that row?`, a+b-1);
        default: return number(`${b} teams of ${a} people stand in one line, one team after another. What position starts the last team?`, (b-1)*a+1);
      }
    }
    if (kind === 7) {
      const total = a+b+c;
      const odds = (q:string, hits:number, outcomes:number) => {
        const side = random(3);
        const wrong = side === 0 && hits+2 <= outcomes ? hits+2 : hits-1;
        const other = side === 1 && hits >= 2 ? hits-2 : hits+1;
        return puzzle("numerical", q, hits+"/"+outcomes, wrong+"/"+outcomes, other+"/"+outcomes);
      };
      if (variant < 3) {
        const colours = shuffle(["red","blue","gold","green","pink","white"]);
        const target = [colours[0], "not "+colours[1], colours[1]+" or "+colours[0]][variant];
        return odds(`A bag has ${a} ${colours[0]}, ${b} ${colours[1]} and ${c} ${colours[2]} beads. What’s the chance a random bead is ${target}?`, [a,a+c,a+b][variant], total);
      }
      if (variant === 3) return odds(`Pick a random card numbered 1 to ${total}. What’s the chance it’s above ${a}?`, total-a,total);
      if (variant === 4) return odds(`A fair spinner has ${total} equal sectors. ${b} are blank. What’s the chance of a non-blank spin?`, total-b,total);
      if (variant === 5) return odds(`Choose a whole number from 1 to ${total} at random. What’s the chance it’s a multiple of ${c}?`, Math.floor(total/c), total);
      return odds(`A deck has ${a} stars and ${b} moons. Remove one star. What’s the chance the next random card is a star?`, a-1,a+b-1);
    }
    if (kind === 10) {
      const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
      const start = random(7);
      const steps = [a,-a,b*c,a+b,a-b,2*b+c,a*c-1][variant];
      const instructions = [
        `What day is it ${a} days later?`, `What day was it ${a} days earlier?`,
        `A bell rings now and every ${b} days. On what day will it ring ${c} intervals from now?`,
        `A parcel ships in ${a} days, then travels for ${b} days. Which day does it arrive?`,
        `A trip is in ${a} days. What day is ${b} days before the trip?`,
        `Training starts today and lasts ${b} days, followed by ${c} days off and ${b} more training days. What day starts the next cycle?`,
        `A festival starts today and runs for ${a*c} days including today. Which weekday is its final day?`,
      ];
      const day = (n: number) => days[((start+steps+n)%7+7)%7];
      return puzzle("logical", `Today is ${days[start]}. ${instructions[variant]}`, day(0), day(1), day(-1));
    }
    if (kind === 11) {
      switch (variant) {
        case 0: return number(`A garden is ${a} m long and ${b} m wide. How many metres of fencing enclose all four sides?`, 2*(a+b));
        case 1: return number(`A floor has ${a} rows of ${b} tiles. How many tiles remain after one full row is removed?`, (a-1)*b);
        case 2: return number(`A square has a perimeter of ${4*a} cm. What is its area in square centimetres?`, a*a);
        case 3: return number(`How many small cubes fill a solid box ${a} cubes long, ${b} wide and ${c} high?`, a*b*c);
        case 4: return number(`A ${a} by ${2*b} rectangle is cut along one diagonal. How many square units are in each half?`, a*b);
        case 5: return number(`A ${a+b} by ${b+c} grid has a border one cell thick. How many cells are inside the border, excluding it?`, (a+b-2)*(b+c-2));
        default: return number(`A straight path has ${a} equally spaced posts, ${b} metres apart. How many metres from the first to the last?`, (a-1)*b);
      }
    }
    if (kind === 12) {
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const start = random(26);
      const distance = 1+random(level+2);
      const letter = (offset:number) => alphabet[(start+offset+52)%26];
      const step = variant%2 ? -distance : distance;
      const count = 3+Math.floor(level/2);
      const series = Array.from({length: count},(_,i) => letter(i*step));
      if (variant < 2) return puzzle("logical", `Go ${distance} ${distance===1?"letter":"letters"} ${step>0?"forward":"backward"} from ${letter(0)}. Wrap between Z and A. Where do you land?`, letter(step),letter(step+1),letter(step-1));
      if (variant < 4) return puzzle("logical", "Take equal steps through the alphabet, wrapping between Z and A. What comes next?", letter(step*count),letter(step*count+1),letter(step*count-1),series.join(" "));
      const source = shuffle(alphabet.split("")).slice(0,level+2);
      const sorted = [...source].sort();
      const target = [0,1,sorted.length-1][variant-4];
      return puzzle("logical", `Which letter comes ${["first","second","last"][variant-4]} in alphabetical order?`, sorted[target],sorted[(target+1)%sorted.length],sorted[(target+2)%sorted.length],source.join(" "));
    }
    if (kind === 13) {
      const sets = [
        [`A bag holds ${a} red socks and ${b} blue socks. How many must you draw without looking to guarantee a red sock?`,b+1],
        [`There are ${a} keys and exactly one fits. In the worst case, how many different keys must you try to open the door?`,a],
        [`${a} teams each play every other team exactly once. How many matches are played?`,a*(a-1)/2],
        [`You can pick one of ${a} routes out and one of ${b} routes back. How many round trips are possible?`,a*b],
        [`A lock has ${c} switches, each on or off, and a dial with ${b} positions. How many settings are possible?`,2**c*b],
        [`${a} runners race without ties. How many possible first and second place finishes are there, counting order?`,a*(a-1)],
        [`There are ${a} different flavours. Choose two different scoops, ignoring order. How many pairs are possible?`,a*(a-1)/2],
      ] as const;
      const [prompt, answer] = sets[variant];
      return number(prompt, answer);
    }
    if (kind === 14) {
      const value = (a+b)*10;
      const pct = c*10;
      const change = (a+b)*c;
      switch (variant) {
        case 0: return number(`What is ${pct}% of ${value}?`, change);
        case 1: return number(`A price of ${value} drops by ${pct}%. What is the new price?`, value-change);
        case 2: return number(`${change} out of ${value} votes were in favour. What percentage is that?`, pct, undefined, 10);
        case 3: return number(`A tank is ${pct}% full with ${change} litres. How many litres can it hold?`,value,undefined,10);
        case 4: return number(`An audience of ${value} grows by ${pct}%. How many people are there now?`,value+change);
        case 5: return number(`You read ${pct}% of a ${value}-page book. How many pages remain?`,value-change);
        default: return number(`A ${value} m trail is split in two. The shorter leg is ${a*5} m. How long is the other leg in metres?`,value-a*5);
      }
    }
    const reverse = [...code].reverse();
    const shift = 1+random(last-1);
    const left = code.slice(shift).concat(code.slice(0,shift));
    const right = code.slice(-shift).concat(code.slice(0,-shift));
    const moves: [string,string[]][] = [
      ["Reverse the order.",reverse],
      ["Swap the two end digits.",[code[last],...code.slice(1,last),code[0]]],
      [`Move the first ${shift} to the end in order.`,left],
      [`Move the last ${shift} to the front in order.`,right],
      ["Reverse the order, then drop the new first digit.",reverse.slice(1)],
      ["Keep the first digit and reverse the rest.",[code[0],...reverse.slice(0,last)]],
      ["Swap the first two digits, then reverse the whole code.",[...reverse.slice(0,last-1),code[0],code[1]]],
    ];
    const [rule, result] = moves[variant];
    const one = [result[1],result[0],...result.slice(2)];
    const two = [...result.slice(1),result[0]];
    return puzzle("spatial", rule+" What do you get?", result.join(""), one.join(""), two.join(""),code.join(""));
  };
}
