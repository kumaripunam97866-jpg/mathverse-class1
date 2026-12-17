// Quick validation for Level 1 question set.
import { generateLevel1, generateCount, generateOneMore, makeOptions, mulberry32, questionKey } from "../src/questions.js";

let failures = 0;
function check(cond, msg) {
  if (!cond) {
    failures++;
    console.log("FAIL:", msg);
  }
}

const level = generateLevel1();
check(level.length === 40, `expected 40 questions, got ${level.length}`);

const seen = new Set();
const tagCounts = {};
for (const q of level) {
  const key = questionKey(q);
  check(!seen.has(key), `duplicate question: ${key}`);
  seen.add(key);
  tagCounts[q.concept_tag] = (tagCounts[q.concept_tag] || 0) + 1;
  check(Number.isInteger(q.answer) && q.answer > 0, `answer must be positive integer: ${q.id}`);
  check(Array.isArray(q.options) && q.options.length === 3, `need 3 options: ${q.id}`);
  check(new Set(q.options).size === 3, `options must be unique: ${q.id}`);
  check(q.options.every((o) => Number.isInteger(o) && o > 0), `options must be positive: ${q.id}`);
  check(q.options.includes(q.answer), `answer missing from options: ${q.id}`);
  check(typeof q.question_hi === "string" && q.question_hi.length > 0 && q.question_hi.length <= 80, `bad hi text: ${q.id}`);
  check(typeof q.question_en === "string" && q.question_en.length > 0 && q.question_en.length <= 110, `bad en text: ${q.id}`);
  check(typeof q.hint_hi === "string" && q.hint_hi.length > 0, `hint missing: ${q.id}`);
  check(Array.isArray(q.visual.items) && q.visual.items.length >= 1 && q.visual.items.length <= 9, `bad visual: ${q.id}`);
  check(q.answer === (q.visual.items.length + (q.concept_tag === "COUNT_ONE_MORE" ? 1 : 0)), `answer wrong: ${q.id}`);
}

const rng = mulberry32(42);
for (let i = 0; i < 1000; i++) {
  const d = 1 + (i % 10);
  const q1 = generateCount(d, rng, `${i}`);
  check(q1.answer === q1.visual.items.length && q1.answer <= (d <= 3 ? 5 : 9), `generateCount bad answer: ${q1.id}`);
  check(new Set(q1.options).size === 3 && q1.options.includes(q1.answer) && q1.options.every((o) => o > 0), `generateCount bad options: ${q1.id}`);
  const q2 = generateOneMore(d, rng, `${i}`);
  check(q2.answer === q2.visual.items.length + 1 && q2.answer <= 9, `generateOneMore bad answer: ${q2.id}`);
  check(new Set(q2.options).size === 3 && q2.options.includes(q2.answer) && q2.options.every((o) => o > 0), `generateOneMore bad options: ${q2.id}`);
}

for (let a = 1; a <= 9; a++) {
  for (let i = 0; i < 200; i++) {
    const { options } = makeOptions(a, rng);
    check(options.length === 3 && new Set(options).size === 3 && options.every((o) => o > 0) && options.includes(a), `makeOptions bad for ${a}`);
  }
}

console.log("Level 1 counts:", tagCounts);
console.log(failures === 0 ? "PASS: Level 1 validation (40 questions, 1000 runs/generator)" : `FAILED: ${failures} checks`);
process.exit(failures === 0 ? 0 : 1);
