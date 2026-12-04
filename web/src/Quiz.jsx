import { useEffect, useRef, useState } from "react";
import { Check, Question, Rich, useApp } from "./ui.jsx";

// The quiz is its own page of the course. Finishing it completes onboarding,
// which is what makes the "Ask Health101" button appear on every page.
// With the presenter shortcut on (config/demo.json), the dots at the top jump to any question.
// A question passed over that way is left out of the result, so the score only counts the
// questions that were answered.
export default function Quiz({ quiz, last, record, go }) {
  const { s, skipAhead } = useApp();
  const t = s.quiz;
  const questions = quiz.questions;
  const [stage, setStage] = useState(last ? "done" : "intro"); // intro | question | done
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState([]);
  const [result, setResult] = useState(last ? { correct: last.correct, total: last.total } : null);
  const heading = useRef(null);

  useEffect(() => {
    heading.current?.focus();
  }, [stage, idx]);

  const start = () => {
    setPicks([]);
    setIdx(0);
    setStage("question");
  };
  const next = () => {
    if (idx + 1 < questions.length) return setIdx(idx + 1);
    const answered = questions.filter((_, i) => picks[i] !== undefined && picks[i] !== null);
    const correct = questions.filter((q, i) => picks[i] === q.correct_index).length;
    const r = { correct, total: answered.length };
    setResult(r);
    record({ quiz: r });
    setStage("done");
  };

  return (
    <div className="page lesson quiz">
      <header className="lesson-head">
        <div>
          <p className="eyebrow">{t.eyebrow(questions.length)}</p>
          <h1 tabIndex={-1} ref={heading}>
            <Rich parts={quiz.title} />
          </h1>
        </div>
        {stage === "question" && (
          <ol className="dots" aria-label={t.questionOf(idx + 1, questions.length)}>
            {questions.map((_, i) => (
              <li key={i} className={i === idx ? "current" : i < idx ? "seen" : ""}>
                {skipAhead && <button aria-label={t.goToQuestion(i + 1, questions.length)} aria-current={i === idx ? "step" : undefined} onClick={() => setIdx(i)} />}
              </li>
            ))}
          </ol>
        )}
      </header>

      {stage === "intro" && (
        <div className="screen narrow">
          <p className="story-text">
            <Rich parts={quiz.intro} />
          </p>
          <div className="actions">
            <button className="btn primary large" onClick={start}>
              {t.start}
            </button>
          </div>
        </div>
      )}

      {stage === "question" && (
        <>
          <div className="screen narrow">
            <p className="eyebrow">
              {t.questionOf(idx + 1, questions.length)} · {questions[idx].kind === "scenario" ? t.scenario : t.yourPlan}
            </p>
            <Question
              key={idx}
              q={questions[idx]}
              picked={picks[idx] ?? null}
              onPick={(i) => setPicks((p) => Object.assign([...p], { [idx]: i }))}
              labels={t}
            />
          </div>
          <footer className="lesson-nav">
            <span />
            <span className="lesson-count" aria-hidden="true">
              {t.questionOf(idx + 1, questions.length)}
            </span>
            <button className="btn primary" disabled={picks[idx] === undefined} onClick={next}>
              {idx + 1 < questions.length ? t.next : t.finish}
            </button>
          </footer>
        </>
      )}

      {stage === "done" && result && (
        <div className="screen narrow result">
          <p className="eyebrow done-eyebrow">
            <Check /> {t.lastResult}
          </p>
          <h2 className="screen-title big">{t.doneTitle}</h2>
          <p className="result-score">{t.doneScore(result.correct, result.total)}</p>
          <p className="callout">{t.askNow}</p>
          <p className="fineprint">
            {t.mobile}:{" "}
            <a href="app" target="_blank" rel="noopener">
              {t.mobileLink} <span aria-hidden="true">↗</span>
            </a>
          </p>
          <div className="actions">
            <button className="btn primary large" onClick={() => go({ page: "plan" })}>
              {t.toPlan}
            </button>
            <button className="btn" onClick={start}>
              {t.retake}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
