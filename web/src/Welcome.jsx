import { Fact, useApp } from "./ui.jsx";

// The course overview: who it is for, which campus and plan it covers, and what is inside.
export default function Welcome({ boot, course, items, nextUp, doneCount, go, open, onReset, prefs, onPrefs }) {
  const { s } = useApp();
  const w = s.welcome;
  const { student, planCard, courseTitle } = boot;
  const started = doneCount > 0;
  const cta = !started ? w.start : nextUp ? w.resume : w.review;
  const target = nextUp ? nextUp.route : items[0].route;

  // Home country and language. The home country starts as the United States, where the school
  // is. A country that has a notes file in data/bridges/ adds notes to lessons 1 and 2. The
  // language choice changes the whole course when it has a translation, and the notes with it.
  const bridges = boot.bridges ?? [];
  const bridge = bridges.find((b) => b.code === prefs.homeCountry);
  const languages = [
    ...new Map([...(boot.courseLanguages ?? []).map((l) => [l.code, l.label]), ...bridges.map((b) => [b.language, b.languageLabel])]).entries(),
  ];
  const choiceDetail = bridge ? w.notesOn : prefs.homeCountry === "other" ? w.notesOther : null;
  // A country's name: the interface wording for this language if it has one, else the name the
  // notes file gives. Not the browser's own list of country names, which differs by browser
  // (Safari says "China mainland").
  const countryName = (b) => w.countries?.[b.code] ?? b.country;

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
        <div className="you-item you-choices">
          <label className="you-choice">
            <span className="you-label">{w.homeCountry}</span>
            <select value={prefs.homeCountry} onChange={(e) => onPrefs({ homeCountry: e.target.value })}>
              <option value="US">{w.countryUS}</option>
              {bridges.map((b) => (
                <option key={b.code} value={b.code}>
                  {countryName(b)}
                </option>
              ))}
              <option value="other">{w.countryOther}</option>
            </select>
          </label>
          <label className="you-choice">
            <span className="you-label">{w.language}</span>
            <select value={prefs.language} onChange={(e) => onPrefs({ language: e.target.value })}>
              <option value="en">{w.english}</option>
              {languages.map(([code, label]) => (
                <option key={code} value={code} lang={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {choiceDetail && (
          <p className="you-note" aria-live="polite">
            {choiceDetail}
          </p>
        )}
      </section>

      <section className="inside">
        <h2 className="section-title">{w.insideTitle}</h2>
        <ol className="inside-list">
          {items.map((item, i) => (
            <li key={item.key}>
              <button className={`inside-item ${item.done ? "done" : ""}`} onClick={() => open(item)}>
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
