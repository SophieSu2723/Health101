import { useCallback, useEffect, useMemo, useState } from "react";
import { getBootstrap, getProgress, saveProgress, resetDemo } from "./api.js";
import { strings } from "./strings.js";
import { AppContext, Check } from "./ui.jsx";
import Welcome from "./Welcome.jsx";
import Module from "./Module.jsx";
import PlanCard from "./PlanCard.jsx";
import Ask from "./Ask.jsx";

const ROUTES = ["welcome", "module", "plan", "ask"];

function readRoute() {
  const r = window.location.hash.replace(/^#\/?/, "");
  return ROUTES.includes(r) ? r : "welcome";
}

export default function App() {
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(null);
  const [route, setRoute] = useState(readRoute);
  // The conversation lives in memory only. It is gone when the page is closed or reloaded.
  const [chat, setChat] = useState([]);
  const s = strings.en;

  useEffect(() => {
    getBootstrap()
      .then((b) => {
        setBoot(b);
        setProgress(b.progress);
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((r) => {
    window.location.hash = `/${r}`;
    document.querySelector(".content")?.scrollTo(0, 0);
  }, []);

  const record = useCallback((patch) => {
    saveProgress(patch)
      .then(setProgress)
      .catch(() => {});
  }, []);

  const onReset = useCallback(() => {
    if (!window.confirm(s.resetConfirm)) return;
    resetDemo()
      .then((p) => {
        setProgress(p);
        setChat([]);
        go("welcome");
      })
      .catch(() => {});
  }, [go, s]);

  const refreshProgress = useCallback(() => {
    getProgress()
      .then(setProgress)
      .catch(() => {});
  }, []);

  const ctx = useMemo(() => ({ mode: boot?.mode ?? "demo", s }), [boot, s]);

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

  const done = {
    module: Boolean(progress.moduleCompletedAt),
    plan: Boolean(progress.planCardViewedAt),
    ask: progress.questionsAsked > 0,
  };
  const { planCard, student } = boot;

  return (
    <AppContext.Provider value={ctx}>
      <div className="app">
        <header className="topbar">
          <button className="brand" onClick={() => go("welcome")} aria-label={`${s.brand}, home`}>
            <span className="brand-mark" aria-hidden="true">
              H
            </span>
            <span className="brand-text">
              <strong>{s.brand}</strong>
              <span className="brand-sub">
                {planCard.campus.replace(/\s*\(.*\)$/, "")} · {planCard.planYear}
              </span>
            </span>
          </button>
          <nav className="steps" aria-label="Progress">
            {["module", "plan", "ask"].map((key, i) => (
              <button
                key={key}
                className={`step ${route === key ? "current" : ""} ${done[key] ? "done" : ""}`}
                aria-current={route === key ? "step" : undefined}
                onClick={() => go(key)}
              >
                <span className="step-num" aria-hidden="true">
                  {done[key] ? <Check /> : i + 1}
                </span>
                <span className="step-label">{s.steps[key]}</span>
                {done[key] && <span className="sr-only">, {s.stepDone}</span>}
              </button>
            ))}
          </nav>
          <span className="who" title={`${student.program}, ${student.campus}`}>
            {student.name}
          </span>
        </header>

        <main className={`content route-${route}`}>
          {route === "welcome" && <Welcome boot={boot} progress={progress} go={go} onReset={onReset} />}
          {route === "module" && <Module module={boot.module} progress={progress} record={record} go={go} />}
          {route === "plan" && <PlanCard card={planCard} record={record} go={go} />}
          {route === "ask" && <Ask chat={chat} setChat={setChat} onAnswered={refreshProgress} />}
        </main>
      </div>
    </AppContext.Provider>
  );
}
