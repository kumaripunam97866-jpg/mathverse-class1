// MATHVERSE Class 1 - Level 1 question generators
// Chapter 1: Numbers and Counting (counting 1-9, one more)

export const LEVEL1 = {
  level: 1,
  chapter: "Numbers and Counting",
  world: "Mango Village",
  difficulty: 1,
  timer: 20,
  totalGates: 40,
  concepts: ["COUNT_1_9", "COUNT_ONE_MORE"],
};

const ITEMS = [
  { emoji: "🥭", hi: "aam", en: "mangoes" },
  { emoji: "🍬", hi: "laddoo", en: "laddoos" },
  { emoji: "🍎", hi: "seb", en: "apples" },
  { emoji: "🍌", hi: "kele", en: "bananas" },
  { emoji: "🏏", hi: "cricket bat", en: "cricket bats" },
  { emoji: "🚌", hi: "bus", en: "buses" },
  { emoji: "⭐", hi: "sitare", en: "stars" },
  { emoji: "🎈", hi: "gubbare", en: "balloons" },
  { emoji: "🐘", hi: "haathi", en: "elephants" },
  { emoji: "🍇", hi: "angoor", en: "grapes" },
  { emoji: "🪁", hi: "patang", en: "kites" },
  { emoji: "🚲", hi: "cycle", en: "cycles" },
  { emoji: "🐟", hi: "machhli", en: "fish" },
  { emoji: "🌸", hi: "phool", en: "flowers" },
  { emoji: "🥥", hi: "nariyal", en: "coconuts" },
  { emoji: "🧁", hi: "cupcake", en: "cupcakes" },
  { emoji: "🦋", hi: "titli", en: "butterflies" },
  { emoji: "🍭", hi: "toffee", en: "toffees" },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function wrongReason(value, answer) {
  if (value === answer - 1) return "ek kam gina";
  if (value === answer + 1) return "ek zyada gina";
  if (value === answer + 2) return "do zyada gina";
  if (value === answer - 2) return "do kam gina";
  return "galat ginti";
}

// Build 3 unique positive options with realistic child mistakes.
export function makeOptions(answer, rng) {
  const candidates = [answer - 1, answer + 1, answer + 2, answer - 2, answer + 3];
  const wrong = [];
  for (const c of candidates) {
    if (c > 0 && c !== answer && !wrong.includes(c)) wrong.push(c);
    if (wrong.length === 2) break;
  }
  const options = shuffle(rng, [answer, wrong[0], wrong[1]]);
  return {
    options,
    wrong_reasons: options.map((v) => (v === answer ? null : wrongReason(v, answer))),
  };
}

export function questionKey(q) {
  return `${q.concept_tag}|${q.question_hi}|${(q.visual && q.visual.items ? q.visual.items.join("") : "")}`;
}

// Concept COUNT_1_9: count objects shown as emoji (1-9).
export function generateCount(difficulty, rng, idSuffix = "0") {
  const max = difficulty <= 3 ? 5 : 9;
  const count = 1 + Math.floor(rng() * max);
  const item = pick(rng, ITEMS);
  const { options, wrong_reasons } = makeOptions(count, rng);
  return {
    id: `COUNT_1_9_${idSuffix}`,
    concept_tag: "COUNT_1_9",
    chapter: "Numbers and Counting",
    question_hi: `Ginti karo: kitne ${item.hi} hain?`,
    question_en: `Count the ${item.en}. How many are there?`,
    visual: { type: "emoji", items: Array(count).fill(item.emoji), item_hi: item.hi, item_en: item.en },
    answer: count,
    options,
    wrong_reasons,
    hint_hi: "Ek-ek karke gino, phir ulte kram me dobara gino.",
    estimated_seconds: 15,
    difficulty,
  };
}

// Concept COUNT_ONE_MORE: one more than a shown group.
export function generateOneMore(difficulty, rng, idSuffix = "0") {
  const max = difficulty <= 3 ? 4 : 6; // shown count up to 8, answer up to 9
  const count = 2 + Math.floor(rng() * max);
  const answer = count + 1;
  const item = pick(rng, ITEMS);
  const { options, wrong_reasons } = makeOptions(answer, rng);
  return {
    id: `COUNT_ONE_MORE_${idSuffix}`,
    concept_tag: "COUNT_ONE_MORE",
    chapter: "Numbers and Counting",
    question_hi: `${item.hi} ${count} hain. Ek aur aaye to kitne honge?`,
    question_en: `There are ${count} ${item.en}. One more comes. How many now?`,
    visual: { type: "emoji", items: Array(count).fill(item.emoji), item_hi: item.hi, item_en: item.en },
    answer,
    options,
    wrong_reasons,
    hint_hi: `${count} ke baad agla number kya aata hai?`,
    estimated_seconds: 15,
    difficulty,
  };
}

// Level 1: 40 unique questions
// 28 current concept + 8 revision (mix) + 4 challenge (one more).
export function generateLevel1() {
  const rng = mulberry32(20261217);
  const questions = [];
  const seen = new Set();

  function add(gen, difficulty, tag) {
    for (let tries = 0; tries < 300; tries++) {
      const q = gen(difficulty, rng, `${tag}_${questions.length + 1}`);
      const key = questionKey(q);
      if (!seen.has(key)) {
        seen.add(key);
        questions.push(q);
        return;
      }
    }
    throw new Error(`Could not create unique question for ${tag}`);
  }

  // 28 current concept questions (easy -> medium for level 1)
  for (let i = 0; i < 28; i++) {
    const diff = i < 6 ? 2 : i < 18 ? 3 : 4;
    add(generateCount, diff, "c1");
  }
  // 8 revision questions (mixed counting)
  for (let i = 0; i < 8; i++) {
    add(generateCount, i < 4 ? 2 : 5, "rev");
  }
  // 4 challenge questions
  for (let i = 0; i < 4; i++) {
    add(generateOneMore, 4, "chal");
  }
  return questions;
}

// Backup question when the child answers wrong or times out.
export function generateExtraQuestion(rng, usedKeys, idSuffix) {
  for (let tries = 0; tries < 200; tries++) {
    const q = tries % 4 === 3 ? generateOneMore(4, rng, `x${idSuffix}`) : generateCount(2 + Math.floor(rng() * 4), rng, `x${idSuffix}`);
    if (!usedKeys.has(questionKey(q))) {
      usedKeys.add(questionKey(q));
      return q;
    }
  }
  return generateCount(5, rng, `x${idSuffix}`);
}
