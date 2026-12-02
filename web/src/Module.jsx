import { useEffect, useRef, useState } from "react";
import { Rich, Check, useApp } from "./ui.jsx";

const TABS = ["intro", "cards", "compare", "quiz"];

export default function Module({ module, progress, record, go }) {
  const { s } = useApp();
  const m = s.module;
  const [tab, setTab] = useState("intro");
  const headingRef = useRef(null);

  const open = (t) => {
    setTab(t);
    document.querySelector(".content")?.scrollTo(0, 0);
  };

  // Move keyboard and screen reader focus to the new section when the tab changes.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else headingRef.current?.focus();
  }, [tab]);

  return (
    <div className="page module">
      <div className="module-head">
        <h1 tabIndex={-1} ref={headingRef}>
          <Rich parts={module.title} />
        </h1>
        <div className="tabs" role="tablist" aria-label="Module sections">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => open(t)}>
              {m.tabs[t]}
            </button>
          ))}
        </div>
      </div>

      {tab === "intro" && <Intro module={module} onNext={() => open("cards")} />}
      {tab === "cards" && <Cards cards={module.flip_cards} onDone={() => open("compare")} />}
      {tab === "compare" && <Compare compare={module.compare} onNext={() => open("quiz")} />}
      {tab === "quiz" && <Quiz quiz={module.quiz} progress={progress} record={record} go={go} />}
    </div>
  );
}

function Intro({ module, onNext }) {
  const { s } = useApp();
  return (
    <section className="intro">
      <div className="scenario">
        <p>
          <Rich parts={module.intro.text} />
        </p>
      </div>
      <h2 className="section-title">{s.module.goalsTitle}</h2>
      <ul className="goals">
        {module.learning_goals.map((g, i) => (
          <li key={i}>
            <Check />
            <span>
              <Rich parts={g} />
            </span>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button className="btn primary" onClick={onNext}>
          {s.module.toCards}
        </button>
      </div>
    </section>
  );
}

function Cards({ cards, onDone }) {
  const { s } = useApp();
  const m = s.module;
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [seen, setSeen] = useState(() => new Set());
  const card = cards[index];
  const last = index === cards.length - 1;

  const move = (i) => {
    if (i < 0 || i >= cards.length) return;
    setIndex(i);
    setFlipped(false);
  };
  const flip = () => {
    setFlipped((f) => !f);
    setSeen((prev) => new Set(prev).add(index));
  };
  const onKey = (e) => {
    if (e.key === "ArrowRight") move(index + 1);
    if (e.key === "ArrowLeft") move(index - 1);
  };

  return (
    <section className="cards" onKeyDown={onKey}>
      <div className="cards-top">
        <p className="counter" aria-live="polite">
          {m.cardOf(index + 1, cards.length)}
        </p>
        <div className="dots">
          {cards.map((_, i) => (
            <button
              key={i}
              className={`dot ${i === index ? "current" : ""} ${seen.has(i) ? "seen" : ""}`}
              aria-label={m.cardOf(i + 1, cards.length)}
              aria-current={i === index ? "true" : undefined}
              onClick={() => move(i)}
            />
          ))}
        </div>
      </div>

      <button className="flip" aria-pressed={flipped} onClick={flip}>
        <span className="flip-inner">
          <span className="face front" aria-hidden={flipped}>
            <span className="face-label">{m.question}</span>
            <span className="face-text">
              <Rich parts={card.front} />
            </span>
            <span className="face-hint">{m.flipHint}</span>
          </span>
          <span className="face back" aria-hidden={!flipped}>
            <span className="face-label">{m.answer}</span>
            <span className="face-text">
              <Rich parts={card.back} />
            </span>
            <span className="face-hint">{m.flipBackHint}</span>
          </span>
        </span>
      </button>

      <div className="actions spread">
        <button className="btn" onClick={() => move(index - 1)} disabled={index === 0}>
          {m.prev}
        </button>
        {last ? (
          <button className="btn primary" onClick={onDone}>
            {m.toCompare}
          </button>
        ) : (
          <button className="btn primary" onClick={() => move(index + 1)}>
            {m.next}
          </button>
        )}
      </div>
    </section>
  );
}

function Compare({ compare, onNext }) {
  const { s } = useApp();
  return (
    <section className="compare">
      <h2 className="section-title">
        <Rich parts={compare.title} />
      </h2>
      <div className="compare-grid" style={{ "--cols": compare.columns.length }}>
        {compare.columns.map((col, c) => (
          <article key={c} className={`option-card ${c === compare.columns.length - 1 ? "urgent" : ""}`}>
            <h3>
              <Rich parts={col} />
            </h3>
            <dl>
              {compare.rows.map((row, r) => (
                <div key={r} className="option-row">
                  <dt>
                    <Rich parts={row.label} />
                  </dt>
                  <dd>
                    <Rich parts={row.values[c]} />
                  </dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
      <p className="fineprint">
        <Rich parts={compare.footnote} />
      </p>
      <div className="actions">
        <button className="btn primary" onClick={onNext}>
          {s.module.toQuiz}
        </button>
      </div>
    </section>
  );
}

function Quiz({ quiz, progress, record, go }) {
  const { s } = useApp();
  const m = s.module;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = quiz[index];
  const last = index === quiz.length - 1;

  const pick = (i) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.correct_index) setCorrect((c) => c + 1);
  };
  const next = () => {
    if (last) {
      setFinished(true);
      record({ moduleCompleted: true, quiz: { correct, total: quiz.length } });
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  };
  const retake = () => {
    setIndex(0);
    setPicked(null);
    setCorrect(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <section className="quiz-done" role="status">
        <span className="done-badge" aria-hidden="true">
          <Check />
        </span>
        <h2>{m.doneTitle}</h2>
        <p>{m.doneScore(correct, quiz.length)}</p>
        <div className="actions center">
          <button className="btn primary" onClick={() => go("plan")}>
            {m.toPlan}
          </button>
          <button className="btn" onClick={retake}>
            {m.retake}
          </button>
        </div>
      </section>
    );
  }

  const right = picked === q.correct_index;
  return (
    <section className="quiz">
      <p className="counter">{m.questionOf(index + 1, quiz.length)}</p>
      <h2 className="quiz-q">
        <Rich parts={q.question} />
      </h2>
      <div className="options" role="group" aria-label={m.questionOf(index + 1, quiz.length)}>
        {q.options.map((opt, i) => {
          const state = picked === null ? "" : i === q.correct_index ? "is-correct" : i === picked ? "is-wrong" : "is-dim";
          return (
            <button key={i} className={`option ${state}`} onClick={() => pick(i)} aria-disabled={picked !== null} aria-pressed={picked === i}>
              <span className="option-letter" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <span>
                <Rich parts={opt} />
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <div className={`feedback ${right ? "good" : "bad"}`}>
            <strong>{right ? m.correct : m.incorrect}</strong>{" "}
            <Rich parts={q.feedback} />
          </div>
        )}
      </div>
      {picked !== null && (
        <div className="actions">
          <button className="btn primary" onClick={next}>
            {last ? m.finish : m.nextQuestion}
          </button>
        </div>
      )}
    </section>
  );
}
