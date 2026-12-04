import { useEffect, useState } from "react";
import { BotAvatar, ChatThread } from "./Chat.jsx";
import { BackIcon, useApp } from "./ui.jsx";

// The help chat in the course. It is not a course page: it opens over the page the student
// was on and "Back" returns there. The conversation lives only in this component, so closing
// the chat throws it away and the next time starts fresh.
export default function Ask({ student, planCard, backTo, onClose, onAnswered }) {
  const { s } = useApp();
  const a = s.ask;
  const [chat, setChat] = useState([]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="chat" role="dialog" aria-label={a.title}>
      <header className="chat-head">
        <button className="chat-back" onClick={onClose}>
          <BackIcon />
          <span>{backTo ? a.back(backTo) : a.backPlain}</span>
        </button>
        <div className="chat-title">
          <BotAvatar />
          <div>
            <h1>{a.title}</h1>
            <p>{a.subtitle(planCard.planName, planCard.planYear)}</p>
          </div>
        </div>
        <span className="chat-campus">{planCard.campus}</span>
      </header>
      <ChatThread student={student} messages={chat} setMessages={setChat} onAnswered={onAnswered} />
    </div>
  );
}
