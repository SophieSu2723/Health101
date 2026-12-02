import { useApp } from "./ui.jsx";

const LANGUAGES = [
  { code: "en", label: "English", ready: true },
  { code: "zh", label: "中文", ready: false },
  { code: "hi", label: "हिन्दी", ready: false },
];

export default function Welcome({ boot, progress, go, onReset }) {
  const { s } = useApp();
  const w = s.welcome;
  const { student, planCard, module } = boot;
  const started = Boolean(progress.moduleCompletedAt);
  const allDone = started && progress.planCardViewedAt;

  return (
    <div className="page welcome">
      <section className="hero">
        <p className="eyebrow">{boot.courseTitle}</p>
        <h1>{w.hello(student.first_name)}</h1>
        <p className="lead">{w.lead(planCard.planName, planCard.planYear)}</p>
        <p className="student-line">
          {student.name} · {student.program} · {student.campus} · {student.arrival}
        </p>
        <div className="hero-actions">
          <button className="btn primary large" onClick={() => go(started ? (allDone ? "ask" : "plan") : "module")}>
            {started ? w.resume : w.start}
          </button>
          {started && (
            <button className="btn ghost-light" onClick={() => go("module")}>
              {w.review}
            </button>
          )}
        </div>
      </section>

      <section className="welcome-grid">
        <div>
          <h2 className="section-title">{w.stepsTitle}</h2>
          <ol className="todo">
            <li>
              <button className="todo-item" onClick={() => go("module")}>
                <span className="todo-num" aria-hidden="true">1</span>
                <span>
                  <strong>{w.step1}</strong>
                  <span className="todo-detail">{w.step1Detail(module.estimated_minutes)}</span>
                </span>
              </button>
            </li>
            <li>
              <button className="todo-item" onClick={() => go("plan")}>
                <span className="todo-num" aria-hidden="true">2</span>
                <span>
                  <strong>{w.step2}</strong>
                  <span className="todo-detail">{w.step2Detail}</span>
                </span>
              </button>
            </li>
            <li>
              <button className="todo-item" onClick={() => go("ask")}>
                <span className="todo-num" aria-hidden="true">3</span>
                <span>
                  <strong>{w.step3}</strong>
                  <span className="todo-detail">{w.step3Detail}</span>
                </span>
              </button>
            </li>
          </ol>
        </div>

        <aside className="side">
          <h2 className="section-title">{w.language}</h2>
          <div className="lang" role="group" aria-label={w.language}>
            {LANGUAGES.map((l) => (
              <button key={l.code} className={`chip ${l.code === "en" ? "active" : ""}`} disabled={!l.ready} aria-pressed={l.code === "en"} lang={l.code}>
                {l.label}
                {!l.ready && <span className="chip-soon" lang="en"> · {w.soon}</span>}
              </button>
            ))}
          </div>
          <p className="fineprint">{w.notMedical}</p>
        </aside>
      </section>

      <footer className="page-foot">
        <button className="linkbtn" onClick={onReset}>
          {s.reset}
        </button>
      </footer>
    </div>
  );
}
