import { useEffect, useRef, useState } from "react";
import { askHealth101, getHealth } from "./api.js";
import { BackIcon, useApp } from "./ui.jsx";

// The help chat. It is not a course page: it opens over the page the student was on and
// "Back" returns there. The conversation lives only in this component, so closing the chat
// throws it away and the next time starts fresh.

// Turns the model's plain text (short paragraphs, "- " bullets, **bold**) into elements.
function bold(text, keyBase) {
  const stars = text.split("**").length - 1;
  const clean = stars % 2 === 1 ? text.replace(/\*\*(?!.*\*\*)/, "") : text; // half-typed bold while streaming
  return clean.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 === 1 ? <strong key={`${keyBase}-${i}`}>{part}</strong> : part));
}

function Answer({ text }) {
  const blocks = [];
  let para = [];
  let list = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    if (list.length) blocks.push({ type: "ul", items: list });
    para = [];
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) flush();
    else if (/^[-•]\s+/.test(line)) {
      if (para.length) flush();
      list.push(line.replace(/^[-•]\s+/, ""));
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return blocks.map((b, i) =>
    b.type === "ul" ? (
      <ul key={i}>
        {b.items.map((item, j) => (
          <li key={j}>{bold(item, `${i}-${j}`)}</li>
        ))}
      </ul>
    ) : (
      <p key={i} className={/^(Source|来源|स्रोत)\s*[:：]/.test(b.text) ? "source-line" : undefined}>
        {bold(b.text, i)}
      </p>
    ),
  );
}

export default function Ask({ student, planCard, backTo, onClose, onAnswered }) {
  const { s } = useApp();
  const a = s.ask;
  const [chat, setChat] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState(null);
  const scroller = useRef(null);
  const input = useRef(null);
  const request = useRef(null);

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth({ qa: "error" }));
    input.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      request.current?.abort(); // leaving the chat stops an answer that is still streaming
    };
  }, [onClose]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat]);

  const patchLast = (fn) => setChat((prev) => prev.map((m, i) => (i === prev.length - 1 ? fn(m) : m)));

  const ask = async (text) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = chat.filter((m) => m.text && !m.failed).map((m) => ({ role: m.role, text: m.text }));
    setChat((prev) => [...prev, { role: "student", text: question }, { role: "health101", text: "", pending: true }]);
    setDraft("");
    setBusy(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      await askHealth101(question, history, {
        signal: controller.signal,
        onDelta: (t) => patchLast((m) => ({ ...m, text: m.text + t })),
        onDone: () => {
          patchLast((m) => ({ ...m, pending: false }));
          onAnswered();
        },
        onError: (message) => patchLast((m) => ({ ...m, pending: false, failed: true, text: message || a.failed })),
      });
    } catch {
      if (controller.signal.aborted) return;
      patchLast((m) => ({ ...m, pending: false, failed: true, text: a.failed }));
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false);
        input.current?.focus();
      }
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(draft);
    }
  };

  const bot = (
    <span className="bot-avatar" aria-hidden="true">
      H
    </span>
  );

  return (
    <div className="chat" role="dialog" aria-label={a.title}>
      <header className="chat-head">
        <button className="chat-back" onClick={onClose}>
          <BackIcon />
          <span>{backTo ? a.back(backTo) : a.backPlain}</span>
        </button>
        <div className="chat-title">
          {bot}
          <div>
            <h1>{a.title}</h1>
            <p>{a.subtitle(planCard.planName, planCard.planYear)}</p>
          </div>
        </div>
        <span className="chat-campus">{planCard.campus}</span>
      </header>

      <div className="chat-scroll" ref={scroller}>
        <ol className="messages" aria-live="polite">
          {health?.qa === "error" && (
            <li className="chat-alert" role="alert">
              {a.notConnected}
            </li>
          )}
          <li className="msg health101">
            {bot}
            <div className="bubble">
              <p>{a.greeting(student.first_name)}</p>
            </div>
          </li>
          {chat.length === 0 && (
            <li className="starters">
              <p>{a.tryOne}</p>
              {a.starters.map((q) => (
                <button key={q} className="starter" onClick={() => ask(q)} disabled={busy}>
                  {q}
                </button>
              ))}
            </li>
          )}
          {chat.map((m, i) => (
            <li key={i} className={`msg ${m.role} ${m.failed ? "failed" : ""}`}>
              {m.role === "health101" && bot}
              <div className="bubble">
                <span className="sr-only">{m.role === "student" ? a.you : s.brand}: </span>
                {m.role === "student" ? (
                  <p>{m.text}</p>
                ) : m.text ? (
                  <Answer text={m.text} />
                ) : (
                  <p className="typing">
                    <span className="typing-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {a.thinking}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="composer-wrap">
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <textarea
            ref={input}
            rows={1}
            value={draft}
            maxLength={1000}
            placeholder={a.placeholder}
            aria-label={a.placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button className="btn primary" type="submit" disabled={busy || !draft.trim()}>
            {a.send}
          </button>
        </form>
        <p className="chat-note">{a.note}</p>
      </div>
    </div>
  );
}
