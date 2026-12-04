// Demo student progress, kept in a small local file so it survives a restart.
// Holds completion flags, counts, and the home country and language picked on the Welcome page.
// Nothing a student typed is stored here.

import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DIR = fileURLToPath(new URL("../var/", import.meta.url));
const FILE = DIR + "state.json";

// lessons: { "<lesson id>": "<time completed>" }   quiz: { correct, total, completedAt }
// quizSkippedAt: set only by the presenter's skip-ahead shortcut. The quiz was passed over, not taken, so there is no score.
// prefs: { homeCountry: a code from the list the server allows, "US" until the student picks another (the school is in the United States),
//          language: "en", or the language of a course translation or a notes file }
const empty = () => ({ lessons: {}, quiz: null, quizSkippedAt: null, planCardViewedAt: null, questionsAsked: 0, prefs: { homeCountry: "US", language: "en" } });
const shape = (saved) => {
  const e = empty();
  return {
    lessons: saved?.lessons && typeof saved.lessons === "object" ? saved.lessons : e.lessons,
    quiz: saved?.quiz?.completedAt ? saved.quiz : e.quiz,
    quizSkippedAt: typeof saved?.quizSkippedAt === "string" ? saved.quizSkippedAt : e.quizSkippedAt,
    planCardViewedAt: saved?.planCardViewedAt ?? e.planCardViewedAt,
    questionsAsked: Number.isInteger(saved?.questionsAsked) ? saved.questionsAsked : e.questionsAsked,
    prefs: {
      homeCountry: typeof saved?.prefs?.homeCountry === "string" && saved.prefs.homeCountry ? saved.prefs.homeCountry : e.prefs.homeCountry,
      language: typeof saved?.prefs?.language === "string" ? saved.prefs.language : e.prefs.language,
    },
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
// allowed: { countries, languages }, the choices the Welcome page offers, for the same reason,
// and skipAhead, which is true only when config/demo.json turns the presenter shortcut on.
export function updateProgress(studentId, patch, lessonIds = [], allowed = {}) {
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
  // Presenter shortcut: everything before the item being opened counts as done.
  if (allowed.skipAhead === true && typeof patch.skipTo === "string") {
    const order = [...lessonIds.map((id) => `lesson:${id}`), "quiz", "plan"];
    for (const key of order.slice(0, Math.max(order.indexOf(patch.skipTo), 0))) {
      if (key === "quiz") {
        if (!cur.quiz && !cur.quizSkippedAt) cur.quizSkippedAt = now;
      } else {
        const id = key.slice("lesson:".length);
        if (!cur.lessons[id]) cur.lessons[id] = now;
      }
    }
  }
  if (patch.questionAsked === true) cur.questionsAsked += 1;
  if ((allowed.countries ?? []).includes(patch.prefs?.homeCountry)) cur.prefs.homeCountry = patch.prefs.homeCountry;
  if ((allowed.languages ?? []).includes(patch.prefs?.language)) cur.prefs.language = patch.prefs.language;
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
