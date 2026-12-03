import { useEffect, useRef, useState } from "react";
import { Check, Question, Rich, useApp } from "./ui.jsx";

// One lesson = one page of the course. Its screens (reading, cards to turn over, a table,
// a quick check, a recap) are shown one at a time, so each fits the frame without scrolling.

function FlipCard({ card }) {
  const { s } = useApp();
  const [flipped, setFlipped] = useState(false);
  return (
    <button className="flip" aria-pressed={flipped} onClick={() => setFlipped((f) => !f)}>
      <span className="flip-inner">
        <span className="face front" aria-hidden={flipped}>
          <strong className="face-title">
            <Rich parts={card.front} />
          </strong>
          {card.sub && (
            <span className="face-sub">
              <Rich parts={card.sub} />
            </span>
          )}
          <span className="face-hint">{s.lesson.flipHint}</span>
        </span>
        <span className="face back" aria-hidden={!flipped}>
          <span className="face-label">
            <Rich parts={card.front} />
          </span>
          <span className="face-body">
            <Rich parts={card.back} />
          </span>
          <span className="face-hint">{s.lesson.flipBackHint}</span>
        </span>
      </span>
    </button>
  );
}

function Screen({ screen, picked, onPick }) {
  const { s } = useApp();
  const l = s.lesson;
  switch (screen.type) {
    case "story":
      return (
        <div className="screen story">
          <div className="story-main">
            <p className="eyebrow">
              <Rich parts={screen.kicker} />
            </p>
            <h2 className="screen-title big">
              <Rich parts={screen.heading} />
            </h2>
            <p className="story-text">
              <Rich parts={screen.text} />
            </p>
          </div>
          <div className="story-side">
            <h3>
              <Rich parts={screen.points_title} />
            </h3>
            <ul className="ticks">
              {screen.points.map((p, i) => (
                <li key={i}>
                  <Check />
                  <span>
                    <Rich parts={p} />
                  </span>
                </li>
              ))}
            </ul>
            {screen.aside && (
              <p className="aside">
                <Rich parts={screen.aside} />
              </p>
            )}
          </div>
        </div>
      );
    case "cards":
      return (
        <div className="screen">
          <h2 className="screen-title">
            <Rich parts={screen.heading} />
          </h2>
          <p className="screen-text">
            <Rich parts={screen.text} />
          </p>
          <div className={`flipgrid cols-${screen.columns ?? 2}`}>
            {screen.cards.map((c, i) => (
              <FlipCard key={i} card={c} />
            ))}
          </div>
          {screen.footnote && (
            <p className="fineprint">
              <Rich parts={screen.footnote} />
            </p>
          )}
        </div>
      );
    case "terms":
      return (
        <div className="screen">
          <h2 className="screen-title">
            <Rich parts={screen.heading} />
          </h2>
          <p className="screen-text">
            <Rich parts={screen.text} />
          </p>
          <div className="terms">
            {screen.items.map((t, i) => (
              <div className="term" key={i}>
                <h3>
                  <Rich parts={t.term} />
                </h3>
                <p className="term-def">
                  <Rich parts={t.definition} />
                </p>
                <div className="term-yours">
                  <span>
                    <Rich parts={t.on_plan_label} />
                  </span>
                  <strong>
                    <Rich parts={t.on_plan} />
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case "table":
      return (
        <div className="screen">
          <h2 className="screen-title">
            <Rich parts={screen.heading} />
          </h2>
          <p className="screen-text">
            <Rich parts={screen.text} />
          </p>
          <table className="compare">
            <thead>
              <tr>
                {screen.columns.map((c, i) => (
                  <th key={i} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {screen.rows.map((r, i) => (
                <tr key={i}>
                  <th scope="row">
                    <Rich parts={r.label} />
                  </th>
                  {r.values.map((v, j) => (
                    <td key={j} className={j === 0 ? "good" : ""}>
                      <Rich parts={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {screen.footnote && (
            <p className="callout">
              <Rich parts={screen.footnote} />
            </p>
          )}
        </div>
      );
    case "check":
      return (
        <div className="screen narrow">
          <p className="eyebrow">
            <Rich parts={screen.heading} />
          </p>
          <Question q={screen} picked={picked} onPick={onPick} labels={l} />
        </div>
      );
    case "recap":
      return (
        <div className="screen narrow">
          <p className="eyebrow done-eyebrow">
            <Check /> {l.recapDone}
          </p>
          <h2 className="screen-title big">
            <Rich parts={screen.heading} />
          </h2>
          <ul className="recap">
            {screen.points.map((p, i) => (
              <li key={i}>
                <Rich parts={p} />
              </li>
            ))}
          </ul>
        </div>
      );
    default:
      return null;
  }
}

export default function Lesson({ lesson, number, total, onFinish, onExit }) {
  const { s } = useApp();
  const l = s.lesson;
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState({}); // answers to this lesson's quick checks, by screen
  const heading = useRef(null);
  const screens = lesson.screens;
  const screen = screens[idx];
  const last = idx === screens.length - 1;
  const blocked = screen.type === "check" && picks[idx] === undefined;

  useEffect(() => {
    heading.current?.focus();
  }, [idx]);

  return (
    <div className="page lesson">
      <header className="lesson-head">
        <div>
          <p className="eyebrow">{l.eyebrow(number, total, lesson.estimated_minutes)}</p>
          <h1 tabIndex={-1} ref={heading}>
            <Rich parts={lesson.title} />
          </h1>
        </div>
        <ol className="dots" aria-label={l.screenOf(idx + 1, screens.length)}>
          {screens.map((_, i) => (
            <li key={i} className={i === idx ? "current" : i < idx ? "seen" : ""} />
          ))}
        </ol>
      </header>

      <Screen key={idx} screen={screen} picked={picks[idx] ?? null} onPick={(i) => setPicks((p) => ({ ...p, [idx]: i }))} />

      <footer className="lesson-nav">
        <button className="btn" onClick={() => (idx === 0 ? onExit() : setIdx(idx - 1))}>
          {l.back}
        </button>
        <span className="lesson-count" aria-hidden="true">
          {blocked ? l.answerFirst : l.screenOf(idx + 1, screens.length)}
        </span>
        <button className="btn primary" disabled={blocked} onClick={() => (last ? onFinish() : setIdx(idx + 1))}>
          {last ? l.finish : l.next}
        </button>
      </footer>
    </div>
  );
}
