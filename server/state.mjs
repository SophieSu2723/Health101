// Demo student progress, kept in a small local file so it survives a restart.
// Holds completion flags and counts only. Nothing a student typed is stored here.

import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("../var/", import.meta.url));
const FILE = DIR + "state.json";

const empty = () => ({ moduleCompletedAt: null, quiz: null, planCardViewedAt: null, questionsAsked: 0 });

function readAll() {
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return { students: {} };
  }
}

function writeAll(all) {
  mkdirSync(DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  writeFileSync(tmp, JSON.stringify(all, null, 2));
  renameSync(tmp, FILE);
}

export function getProgress(studentId) {
  return { ...empty(), ...(readAll().students[studentId] ?? {}) };
}

export function updateProgress(studentId, patch) {
  const all = readAll();
  const cur = { ...empty(), ...(all.students[studentId] ?? {}) };
  const now = new Date().toISOString();
  if (patch.moduleCompleted === true && !cur.moduleCompletedAt) cur.moduleCompletedAt = now;
  if (patch.quiz && Number.isInteger(patch.quiz.correct) && Number.isInteger(patch.quiz.total)) {
    cur.quiz = { correct: patch.quiz.correct, total: patch.quiz.total };
  }
  if (patch.planCardViewed === true && !cur.planCardViewedAt) cur.planCardViewedAt = now;
  if (patch.questionAsked === true) cur.questionsAsked += 1;
  all.students[studentId] = cur;
  writeAll(all);
  return cur;
}

export function resetProgress(studentId) {
  const all = readAll();
  delete all.students[studentId];
  writeAll(all);
  return empty();
}
