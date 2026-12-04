import { useEffect, useRef, useState } from "react";
import { Check, Question, Rich, useApp } from "./ui.jsx";
import { GroupMap } from "./PlaceMap.jsx";

// One lesson = one page of the course. Its screens (reading, cards to turn over, a diagram,
// a table, a quick check, a recap) are shown one at a time, so each fits the frame without
// scrolling. A screen with something to do (cards, a question) must be finished before
// "Continue" works, the way an online course works. A finished lesson can be reviewed freely.
// With the presenter shortcut on (config/demo.json), the dots at the top jump to any screen.

function FlipCard({ card, seen, onSeen }) {
  const { s } = useApp();
  const [flipped, setFlipped] = useState(false);
  const toggle = () => {
    setFlipped((f) => !f);
    onSeen();
  };
  // A div, not a button: the back of a card can hold links (an address, a phone number).
  return (
    <div
      className={`flip ${seen ? "seen" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onClick={toggle}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <span className="flip-inner">
        <span className="face front" aria-hidden={flipped}>
          {seen && (
            <span className="face-seen">
              <Check />
              <span className="sr-only">{s.lesson.seen}</span>
            </span>
          )}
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
        <span className="face back" aria-hidden={!flipped} inert={!flipped}>
          <span className="face-label">
            <Rich parts={card.front} />
          </span>
          <span className="face-body">
            <Rich parts={card.back} />
          </span>
          <span className="face-hint">{s.lesson.flipBackHint}</span>
        </span>
      </span>
    </div>
  );
}

// "Who pays" bar. Blue is the student's part, green is the plan's part. `you` is the blue
// part as a percentage of the bar. The bars carry no figures of their own: every amount
// shown beside them is a fact from data/.
function PayBar({ you, size }) {
  return (
    <span className={`paybar ${size ?? ""}`} aria-hidden="true">
      {you > 0 && <span className="pay-you" style={{ flexBasis: `${you}%` }} />}
      {you < 100 && <span className="pay-plan" />}
    </span>
  );
}

// The first percentage written in a piece of content, for example 10 from "10% coinsurance".
function percentIn(parts) {
  const text = typeof parts === "string" ? parts : (parts ?? []).map((p) => (typeof p === "string" ? p : (p.value ?? ""))).join("");
  const m = /(\d{1,3})\s*%/.exec(text);
  return m ? Math.min(100, Number(m[1])) : null;
}

function TermVisual({ item }) {
  const { s } = useApp();
  const l = s.lesson;
  const legend = (a, b) => (
    <span className="pay-legend" aria-hidden="true">
      <span className="you-key">{a}</span>
      {b && <span className="plan-key">{b}</span>}
    </span>
  );
  let bars = null;
  if (item.visual === "copay") {
    // Two bills of different size, the same fixed part for the student.
    bars = (
      <>
        <span className="bill-row">
          <span className="bill-name">{l.smallBill}</span>
          <span className="paybar fixed short" aria-hidden="true">
            <span className="pay-you" />
            <span className="pay-plan" />
          </span>
        </span>
        <span className="bill-row">
          <span className="bill-name">{l.bigBill}</span>
          <span className="paybar fixed" aria-hidden="true">
            <span className="pay-you" />
            <span className="pay-plan" />
          </span>
        </span>
        {legend(l.legendYou, l.legendPlan)}
      </>
    );
  } else if (item.visual === "deductible") {
    bars = (
      <>
        <span className="paybar first" aria-hidden="true">
          <span className="pay-you" />
          <span className="pay-shared" />
        </span>
        {legend(l.youFirst, l.thenShared)}
      </>
    );
  } else if (item.visual === "coinsurance") {
    const pct = percentIn(item.on_plan);
    if (pct === null) return null;
    bars = (
      <>
        <PayBar you={pct} />
        {legend(l.legendYou, l.legendPlan)}
      </>
    );
  } else return null;
  return (
    <div className="term-visual">
      {bars}
      {item.visual_caption && (
        <p className="visual-caption">
          <Rich parts={item.visual_caption} />
        </p>
      )}
    </div>
  );
}

function Screen({ screen, picked, onPick, turned, onTurn }) {
  const { s } = useApp();
  const l = s.lesson;
  switch (screen.type) {
    case "facts":
      return (
        <div className="screen facts">
          <p className="eyebrow">
            <Rich parts={screen.kicker} />
          </p>
          <h2 className="screen-title big">
            <Rich parts={screen.heading} />
          </h2>
          <p className="story-text">
            <Rich parts={screen.text} />
          </p>
          <dl className="statgrid">
            {screen.stats.map((st, i) => (
              <div key={i}>
                <dt>
                  <Rich parts={st.label} />
                </dt>
                <dd>
                  <Rich parts={st.value} />
                </dd>
              </div>
            ))}
          </dl>
          {screen.stats_note && (
            <p className="fineprint">
              <Rich parts={screen.stats_note} />
            </p>
          )}
          {screen.aside && (
            <p className="callout">
              <Rich parts={screen.aside} />
            </p>
          )}
        </div>
      );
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
              <FlipCard key={i} card={c} seen={turned.includes(i)} onSeen={() => onTurn(i)} />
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
                <TermVisual item={t} />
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
    case "stages":
      return (
        <div className="screen">
          <h2 className="screen-title">
            <Rich parts={screen.heading} />
          </h2>
          <p className="screen-text">
            <Rich parts={screen.text} />
          </p>
          <ol className="stages">
            {screen.stages.map((st, i) => (
              <li className="stage" key={i}>
                <p className="stage-label">
                  <span className="stage-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <Rich parts={st.label} />
                </p>
                <PayBar you={st.visual === "you" ? 100 : st.visual === "plan" ? 0 : 22} size="tall" />
                <p className="stage-who">{st.visual === "you" ? l.youPay : st.visual === "plan" ? l.planPays : l.youShare}</p>
                <p className="stage-marker">
                  <Rich parts={st.marker} />
                </p>
                <p className="stage-text">
                  <Rich parts={st.text} />
                </p>
              </li>
            ))}
          </ol>
          {screen.footnote && (
            <p className="callout">
              <Rich parts={screen.footnote} />
            </p>
          )}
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
          <table className={`compare ${screen.variant ? `is-${screen.variant}` : ""}`}>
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
                    <td key={j} className={j === 0 && !screen.variant ? "good" : ""}>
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
    case "map":
      return (
        <div className="screen">
          <h2 className="screen-title">
            <Rich parts={screen.heading} />
          </h2>
          <p className="screen-text">
            <Rich parts={screen.text} />
          </p>
          <GroupMap group={screen.group} select={screen.select} />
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

export default function Lesson({ lesson, number, total, completed, homeNote, onFinish, onExit }) {
  const { s, skipAhead } = useApp();
  const l = s.lesson;
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState({}); // answers to this lesson's quick checks, by screen
  const [turned, setTurned] = useState({}); // cards turned over at least once, by screen
  const [review] = useState(completed); // a lesson finished earlier can be paged through freely
  const heading = useRef(null);
  const screens = lesson.screens;
  const screen = screens[idx];
  const last = idx === screens.length - 1;
  // A home-context note for this screen, when the student picked a home country that has one.
  const note = screen.bridge ? homeNote?.(screen.bridge) : null;

  const seen = turned[idx] ?? [];
  const cardsLeft = screen.type === "cards" ? screen.cards.length - seen.length : 0;
  const unanswered = screen.type === "check" && picks[idx] === undefined;
  const blocked = !review && (unanswered || cardsLeft > 0);
  const status = !blocked ? l.screenOf(idx + 1, screens.length) : unanswered ? l.answerFirst : l.turnAll(seen.length, screen.cards.length);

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
            <li key={i} className={i === idx ? "current" : i < idx ? "seen" : ""}>
              {skipAhead && <button aria-label={l.goToScreen(i + 1, screens.length)} aria-current={i === idx ? "step" : undefined} onClick={() => setIdx(i)} />}
            </li>
          ))}
        </ol>
      </header>

      <Screen
        key={idx}
        screen={screen}
        picked={picks[idx] ?? null}
        onPick={(i) => setPicks((p) => ({ ...p, [idx]: i }))}
        turned={seen}
        onTurn={(i) => setTurned((t) => ((t[idx] ?? []).includes(i) ? t : { ...t, [idx]: [...(t[idx] ?? []), i] }))}
      />

      {note && (
        <p className="callout homenote" lang={note.lang}>
          <Rich parts={note.parts} />
        </p>
      )}

      <footer className="lesson-nav">
        <button className="btn" onClick={() => (idx === 0 ? onExit() : setIdx(idx - 1))}>
          {l.back}
        </button>
        <span className={`lesson-count ${blocked ? "todo" : ""}`} aria-live="polite">
          {status}
        </span>
        <button className="btn primary" disabled={blocked} onClick={() => (last ? onFinish() : setIdx(idx + 1))}>
          {last ? l.finish : l.next}
        </button>
      </footer>
    </div>
  );
}
