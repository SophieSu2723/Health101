// Demo student progress, kept in a small local file so it survives a restart.
// Holds completion flags and counts only. Nothing a student typed is stored here.

import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("../var/", import.meta.url));
const FILE = DIR + "state.json";

// lessons: { "<lesson id>": "<time completed>" }   quiz: { correct, total, completedAt }
const empty = () => ({ lessons: {}, quiz: null, planCardViewedAt: null, questionsAsked: 0 });
const shape = (saved) => {
  const e = empty();
  return {
    lessons: saved?.lessons && typeof saved.lessons === "object" ? saved.lessons : e.lessons,
    quiz: saved?.quiz?.completedAt ? saved.quiz : e.quiz,
    planCardViewedAt: saved?.planCardViewedAt ?? e.planCardViewedAt,
    questionsAsked: Number.isInteger(saved?.questionsAsked) ? saved.questionsAsked : e.questionsAsked,
  };
};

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
  return shape(readAll().students[studentId]);
}

// lessonIds: the lessons that exist, so a made-up id is never stored.
export function updateProgress(studentId, patch, lessonIds = []) {
  const all = readAll();
  const cur = shape(all.students[studentId]);
  const now = new Date().toISOString();
  if (typeof patch.lessonCompleted === "string" && lessonIds.includes(patch.lessonCompleted) && !cur.lessons[patch.lessonCompleted]) {
    cur.lessons[patch.lessonCompleted] = now;
  }
  if (patch.quiz && Number.isInteger(patch.quiz.correct) && Number.isInteger(patch.quiz.total)) {
    cur.quiz = { correct: patch.quiz.correct, total: patch.quiz.total, completedAt: cur.quiz?.completedAt ?? now };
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
