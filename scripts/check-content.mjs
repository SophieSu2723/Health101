// Fails if the course content refers to a fact that is not in data/, or if a translation of the
// course has fallen out of step with the English course.
// Run after any change to content/ or data/:  npm run check:content
import { loadAll } from "../server/data.mjs";

const d = loadAll();
const flat = (parts) =>
  typeof parts === "string" ? parts : parts.map((p) => (typeof p === "string" ? p : p.value ?? `<<${p.missing}>>`)).join("");
let facts = 0;
let unverified = 0;
const walk = (node) => {
  if (Array.isArray(node)) node.forEach(walk);
  else if (node && typeof node === "object") {
    if (typeof node.path === "string" && typeof node.file === "string") {
      facts += 1;
      if (!node.verified) unverified += 1;
    } else Object.values(node).forEach(walk);
  }
};
walk(d.course);
walk(d.planCard);
walk(d.sampleChats);
walk(d.bridges.map((b) => b.notes));
walk(d.translations.map((t) => t.course));

for (const lesson of d.course.lessons) {
  console.log(`Lesson "${flat(lesson.title)}": ${lesson.screens.length} screens (${lesson.screens.map((s) => s.type).join(", ")})`);
  for (const screen of lesson.screens) {
    for (const c of screen.cards ?? []) console.log(`  card   ${flat(c.front)}  ->  ${flat(c.back)}`);
    for (const p of screen.points ?? []) console.log(`  point  ${flat(p)}`);
  }
}
const questions = d.course.quiz.questions;
const scenarios = questions.filter((q) => q.kind === "scenario").length;
console.log(`Quiz: ${questions.length} questions, ${scenarios} of them scenarios.`);
for (const q of questions) console.log(`  q      ${flat(q.question)}  ->  ${flat(q.options[q.correct_index])}`);
console.log(`Mobile app sample chats: ${d.sampleChats.length}.`);
for (const b of d.bridges) {
  console.log(`Home-context notes, ${b.file}: ${Object.keys(b.notes).length} lines${b.nativeReviewed ? "" : `, ${b.languageLabel} NOT yet read by a native speaker`}.`);
  for (const [id, n] of Object.entries(b.notes)) console.log(`  note   ${id}: ${flat(n.en)}${n.own ? `
         ${flat(n.own)}` : ""}`);
}
for (const t of d.translations) {
  console.log(`Course translation, ${t.file}: ${t.problems.length ? "NOT in step with the English course" : "in step with the English course"}${t.nativeReviewed ? "" : `, ${t.languageLabel} NOT yet read by a native speaker`}.`);
}
console.log(`Facts shown in the course, its translations, plan card, sample chats and notes: ${facts} (${unverified} not yet verified against the source).`);

let bad = false;
// A translation must keep the English course's screens, answers and {{tokens}}, and must not
// type in a figure of its own. The server leaves out a translation that fails this.
for (const t of d.translations) {
  for (const p of t.problems) {
    console.error(`
TRANSLATION: ${t.file}: ${p}`);
    bad = true;
  }
}
// A screen names the note that goes with it. Every notes file must have that line, or the
// screen would show a note for one country and nothing for another without anyone noticing.
for (const lesson of d.course.lessons) {
  for (const screen of lesson.screens) {
    if (screen.bridge === undefined) continue;
    for (const b of d.bridges) {
      if (!b.notes[screen.bridge]) {
        console.error(`
MISSING NOTE: a screen in "${flat(lesson.title)}" asks for the note "${screen.bridge}", which ${b.file} does not have (or marks verified: false).`);
        bad = true;
      }
    }
  }
}
for (const q of [...questions, ...d.course.lessons.flatMap((l) => l.screens.filter((s) => s.type === "check"))]) {
  if (!Number.isInteger(q.correct_index) || !q.options[q.correct_index]) {
    console.error(`\nBAD QUESTION: "${flat(q.question)}" has no valid correct_index.`);
    bad = true;
  }
  const texts = q.options.map(flat);
  if (new Set(texts).size !== texts.length) {
    console.error(`\nBAD QUESTION: "${flat(q.question)}" has two options that read the same: ${texts.join(" | ")}`);
    bad = true;
  }
}
if (d.missingTokens.length) {
  console.error(`\nMISSING: content refers to facts that are not in data/: ${d.missingTokens.join(", ")}`);
  bad = true;
}
if (bad) process.exit(1);
console.log("\nAll content tokens resolve to fields in data/.");
