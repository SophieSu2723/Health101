import { Fact, useApp } from "./ui.jsx";

// The course overview: who it is for, which campus and plan it covers, and what is inside.
export default function Welcome({ boot, items, nextUp, doneCount, go, onReset }) {
  const { s } = useApp();
  const w = s.welcome;
  const { student, planCard, course, courseTitle } = boot;
  const started = doneCount > 0;
  const cta = !started ? w.start : nextUp ? w.resume : w.review;
  const target = nextUp ? nextUp.route : items[0].route;

  return (
    <div className="page welcome">
      <section className="hero">
        <p className="eyebrow light">{courseTitle}</p>
        <h1>{w.hello(student.first_name)}</h1>
        <p className="hero-lead">{w.lead(planCard.planName, planCard.planYear, course.estimated_minutes)}</p>
        <button className="btn large on-blue" onClick={() => go(target)}>
          {cta}
        </button>
      </section>

      <section className="you" aria-label={w.campusIs}>
        <div className="you-item">
          <p className="you-label">{w.campusIs}</p>
          <p className="you-value">{planCard.campus}</p>
          <p className="you-detail">{w.campusDetail}</p>
        </div>
        <div className="you-item">
          <p className="you-label">{w.planIs}</p>
          <p className="you-value">
            {planCard.planName}, {planCard.planYear}
          </p>
          <p className="you-detail">
            {w.planDetail(<Fact key="a" f={planCard.administrator} />)}
          </p>
        </div>
        <div className="you-item">
          <p className="you-label">{w.language}</p>
          <p className="you-value">{w.english}</p>
          <p className="you-detail">{w.languageSoon}</p>
        </div>
      </section>

      <section className="inside">
        <h2 className="section-title">{w.insideTitle}</h2>
        <ol className="inside-list">
          {items.map((item, i) => (
            <li key={item.key}>
              <button className={`inside-item ${item.done ? "done" : ""}`} onClick={() => go(item.route)}>
                <span className="inside-num" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="inside-text">
                  <strong>{item.title ?? item.label}</strong>
                  <span>
                    {item.key.startsWith("lesson:")
                      ? course.lessons.find((l) => `lesson:${l.id}` === item.key).summary
                      : item.key === "quiz"
                        ? w.quizDetail
                        : w.planCardDetail}
                  </span>
                </span>
                {item.meta && <span className="inside-meta">{item.meta}</span>}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <footer className="page-foot">
        <p className="fineprint">{w.notMedical}</p>
        <button className="linkbtn" onClick={onReset}>
          {s.reset}
        </button>
      </footer>
    </div>
  );
}
