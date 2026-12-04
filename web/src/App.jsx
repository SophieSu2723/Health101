import { useCallback, useEffect, useMemo, useState } from "react";
import { getBootstrap, getProgress, saveProgress, resetDemo } from "./api.js";
import { strings } from "./strings.js";
import { AppContext, Check, ChatIcon } from "./ui.jsx";
import { MapProvider, MapHost } from "./PlaceMap.jsx";
import Welcome from "./Welcome.jsx";
import Lesson from "./Lesson.jsx";
import Quiz from "./Quiz.jsx";
import PlanCard from "./PlanCard.jsx";
import Ask from "./Ask.jsx";

// Course pages have an address each. The chat is not a course page: it opens over
// whatever page the student is on and closes back to it.
function readHash() {
  const [page, id] = window.location.hash.replace(/^#\/?/, "").split("/");
  if (page === "ask") return { ask: true };
  if (page === "lesson" && id) return { page: "lesson", id };
  if (page === "quiz" || page === "plan") return { page };
  return { page: "welcome" };
}
const hashFor = (r) => (r.page === "lesson" ? `/lesson/${r.id}` : `/${r.page}`);

export default function App() {
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(null);
  const [route, setRoute] = useState(() => {
    const r = readHash();
    return r.ask ? { page: "welcome" } : r;
  });
  const [chatOpen, setChatOpen] = useState(() => Boolean(readHash().ask));
  // The language picked on the Welcome page. It changes the interface wording and, when the
  // course has a translation in that language, the course itself. Plan figures are not translated.
  const language = progress?.prefs?.language ?? "en";
  const s = strings[language] ?? strings.en;

  useEffect(() => {
    document.documentElement.lang = strings[language] ? language : "en";
  }, [language]);

  useEffect(() => {
    getBootstrap()
      .then((b) => {
        setBoot(b);
        setProgress(b.progress);
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    const onHash = () => {
      const r = readHash();
      if (r.ask) return setChatOpen(true);
      setChatOpen(false);
      setRoute(r);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((r) => {
    window.location.hash = hashFor(r);
    document.querySelector(".main")?.scrollTo(0, 0);
  }, []);
  const openChat = useCallback(() => {
    window.location.hash = "/ask";
  }, []);
  const closeChat = useCallback(() => {
    window.location.hash = hashFor(route);
  }, [route]);

  const record = useCallback((patch) => {
    saveProgress(patch)
      .then(setProgress)
      .catch(() => {});
  }, []);

  // The home country and language picked on the Welcome page. Shown at once, then saved.
  const onPrefs = useCallback(
    (patch) => {
      setProgress((p) => ({ ...p, prefs: { ...p.prefs, ...patch } }));
      record({ prefs: patch });
    },
    [record],
  );

  // Opening an item of the course. With the presenter shortcut on (config/demo.json), opening
  // a later item first marks everything before it as done.
  const openItem = useCallback(
    (item, skipsSomething) => {
      if (skipsSomething) record({ skipTo: item.key });
      go(item.route);
    },
    [record, go],
  );

  const refreshProgress = useCallback(() => {
    getProgress()
      .then(setProgress)
      .catch(() => {});
  }, []);

  const onReset = useCallback(() => {
    if (!window.confirm(s.resetConfirm)) return;
    resetDemo()
      .then((p) => {
        setProgress(p);
        go({ page: "welcome" });
      })
      .catch(() => {});
  }, [go, s]);

  const ctx = useMemo(() => ({ mode: boot?.mode ?? "demo", skipAhead: boot?.skipAhead === true, s }), [boot, s]);

  if (error) {
    return (
      <div className="app">
        <div className="state" role="alert">
          <p>{s.loadError}</p>
          <button className="btn" onClick={() => window.location.reload()}>
            {s.retry}
          </button>
        </div>
      </div>
    );
  }
  if (!boot || !progress) {
    return (
      <div className="app">
        <div className="state" role="status">
          <p>{s.loading}</p>
        </div>
      </div>
    );
  }

  const { planCard, student } = boot;
  const course = boot.courses?.[language] ?? boot.course;
  // The note that goes with a lesson screen, for the chosen home country, in the chosen language.
  // The lines come from data/bridges/ through the server. No country chosen, no notes.
  const prefs = progress.prefs ?? { homeCountry: "US", language: "en" };
  const bridge = (boot.bridges ?? []).find((b) => b.code === prefs.homeCountry) ?? null;
  const homeNote = (id) => {
    const n = bridge?.notes[id];
    if (!n) return null;
    return prefs.language === bridge.language && n.own ? { parts: n.own, lang: bridge.language } : { parts: n.en, lang: "en" };
  };
  const lessons = course.lessons;
  const lessonIndex = route.page === "lesson" ? lessons.findIndex((l) => l.id === route.id) : -1;
  const page = route.page === "lesson" && lessonIndex < 0 ? "welcome" : route.page;

  // The course in order: every lesson, then the quiz, then the plan card.
  const items = [
    ...lessons.map((l, i) => ({
      key: `lesson:${l.id}`,
      route: { page: "lesson", id: l.id },
      label: s.rail.lesson(i + 1),
      title: l.title,
      meta: s.rail.minutes(l.estimated_minutes),
      done: Boolean(progress.lessons[l.id]),
    })),
    { key: "quiz", route: { page: "quiz" }, label: s.rail.quiz, title: course.quiz.title, meta: s.rail.minutes(course.quiz.estimated_minutes), done: Boolean(progress.quiz || progress.quizSkippedAt) },
    { key: "plan", route: { page: "plan" }, label: s.rail.planCard, title: null, meta: null, done: Boolean(progress.planCardViewedAt) },
  ];
  const currentKey = page === "lesson" ? `lesson:${route.id}` : page;
  const doneCount = items.filter((i) => i.done).length;
  const nextUp = items.find((i) => !i.done) ?? null;
  const onboarded = Boolean(progress.quiz || progress.quizSkippedAt);
  const open = (item) => openItem(item, boot.skipAhead === true && items.slice(0, items.indexOf(item)).some((x) => !x.done));
  const currentTitle =
    page === "welcome" ? s.rail.overview : page === "lesson" ? s.rail.lesson(lessonIndex + 1) : page === "quiz" ? s.rail.quiz : s.rail.planCard;
  const initials = student.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppContext.Provider value={ctx}>
      <MapProvider map={boot.map}>
      <div className={`app ${onboarded ? "has-help" : ""}`}>
        {/* The course stays mounted while the chat is open, so the student returns to the same screen. */}
        <div className="course" hidden={chatOpen}>
          <aside className="rail">
            <button className="brand" onClick={() => go({ page: "welcome" })} aria-label={`${s.brand}, ${s.rail.overview}`}>
              <span className="brand-mark" aria-hidden="true">
                H
              </span>
              <span className="brand-text">
                <strong>{s.brand}</strong>
                <span className="brand-sub">{course.title}</span>
              </span>
            </button>

            <div className="rail-progress">
              <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={doneCount} aria-label={s.rail.progress(doneCount, items.length)}>
                <span style={{ width: `${(doneCount / items.length) * 100}%` }} />
              </div>
              <p>{s.rail.progress(doneCount, items.length)}</p>
            </div>

            <nav className="outline" aria-label={s.rail.outline}>
              <button className={`outline-item overview ${page === "welcome" ? "current" : ""}`} aria-current={page === "welcome" ? "page" : undefined} onClick={() => go({ page: "welcome" })}>
                <span className="outline-text">
                  <strong>{s.rail.overview}</strong>
                </span>
              </button>
              {items.map((item, i) => (
                <button
                  key={item.key}
                  className={`outline-item ${currentKey === item.key ? "current" : ""} ${item.done ? "done" : ""}`}
                  aria-current={currentKey === item.key ? "page" : undefined}
                  onClick={() => open(item)}
                >
                  <span className="outline-num" aria-hidden="true">
                    {item.done ? <Check /> : i + 1}
                  </span>
                  <span className="outline-text">
                    <span className="outline-label">
                      {item.label}
                      {item.meta && <span className="outline-meta"> · {item.meta}</span>}
                      {item.done && <span className="sr-only">, {s.rail.done}</span>}
                    </span>
                    {item.title && <strong>{item.title}</strong>}
                  </span>
                </button>
              ))}
            </nav>

            <div className="rail-foot">
              <p className="rail-campus">
                <span>{s.rail.campus}</span>
                <strong>{planCard.campus}</strong>
              </p>
              <p className="rail-user" title={s.rail.signedIn}>
                <span className="avatar" aria-hidden="true">
                  {initials}
                </span>
                <span>
                  <span className="sr-only">{s.rail.signedIn} </span>
                  {student.name}
                </span>
              </p>
            </div>
          </aside>

          <main className="main">
            {page === "welcome" && <Welcome boot={boot} course={course} items={items} nextUp={nextUp} doneCount={doneCount} go={go} open={open} onReset={onReset} prefs={prefs} onPrefs={onPrefs} />}
            {page === "lesson" && (
              <Lesson
                key={route.id}
                lesson={lessons[lessonIndex]}
                number={lessonIndex + 1}
                total={lessons.length}
                completed={Boolean(progress.lessons[route.id])}
                homeNote={homeNote}
                onFinish={() => {
                  record({ lessonCompleted: route.id });
                  go(lessonIndex + 1 < lessons.length ? { page: "lesson", id: lessons[lessonIndex + 1].id } : { page: "quiz" });
                }}
                onExit={() => go(lessonIndex > 0 ? { page: "lesson", id: lessons[lessonIndex - 1].id } : { page: "welcome" })}
              />
            )}
            {page === "quiz" && <Quiz quiz={course.quiz} last={progress.quiz} record={record} go={go} />}
            {page === "plan" && <PlanCard card={planCard} record={record} />}
          </main>

          {onboarded && (
            <button className="help-button" onClick={openChat}>
              <ChatIcon />
              {s.ask.button}
            </button>
          )}
        </div>

        {/* Mounted only while open: closing it throws the conversation away. */}
        {chatOpen && <Ask student={student} planCard={planCard} backTo={currentTitle} onClose={closeChat} onAnswered={refreshProgress} />}
        <MapHost />
      </div>
      </MapProvider>
    </AppContext.Provider>
  );
}
