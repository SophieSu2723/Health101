import { createContext, useContext } from "react";
import { strings } from "./strings.js";

// mode: "demo" hides the "check" notes on unverified facts, "dev" shows them.
// skipAhead: the presenter shortcut from config/demo.json (progress dots can be clicked).
export const AppContext = createContext({ mode: "demo", skipAhead: false, s: strings.en });
export const useApp = () => useContext(AppContext);

// The in-app map: the places that have a pin, and how to open the map. Filled by MapProvider
// in PlaceMap.jsx. Without it, an address simply opens Google Maps.
export const MapContext = createContext({ map: null, view: null, openPlace: () => false, openPlaces: () => {}, close: () => {} });
export const useMap = () => useContext(MapContext);

export const mapUrl = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

// One value copied from data/. The tooltip says exactly which file and field it came from.
export function Fact({ f, as: Tag = "span", className = "" }) {
  const { mode, s } = useApp();
  const { map, openPlace } = useMap();
  if (!f) return null;
  if (f.missing) return <span className="missing">{s.notOnFile}</span>;
  const showCheck = mode === "dev" && !f.verified && !f.definition;
  // An address opens the in-app map when the place has a pin there. Otherwise, and on a middle
  // click, it opens Google Maps. The search text is the place's name and address from data/.
  if (f.map) {
    const inApp = Boolean(f.placeId && map);
    return (
      <a
        className={["fact", "addr", className].filter(Boolean).join(" ")}
        href={mapUrl(f.map)}
        target="_blank"
        rel="noopener"
        data-file={f.file}
        data-path={f.path}
        title={inApp ? s.map.show : s.openMap}
        onClick={(e) => {
          e.stopPropagation();
          if (inApp && !e.ctrlKey && !e.metaKey && openPlace(f.placeId)) e.preventDefault();
        }}
      >
        {f.value}
        <span className="addr-arrow" aria-hidden="true">
          {inApp ? (
            <svg viewBox="0 0 16 16" width="11" height="11">
              <path d="M8 1.5a4.6 4.6 0 0 0-4.6 4.6c0 3.3 4.6 8.4 4.6 8.4s4.6-5.1 4.6-8.4A4.6 4.6 0 0 0 8 1.5zm0 6.3a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="currentColor" />
            </svg>
          ) : (
            "↗"
          )}
        </span>
        <span className="sr-only"> ({inApp ? s.map.show : s.openMap})</span>
        {showCheck && <span className="unverified">{s.unverifiedTag}</span>}
      </a>
    );
  }
  return (
    <Tag className={["fact", f.value.length > 60 ? "long" : "", className].filter(Boolean).join(" ")}data-file={f.file} data-path={f.path} title={`${f.file} : ${f.path}`}>
      {f.value}
      {showCheck && (
        <span className="unverified" title={s.unverifiedHint}>
          {s.unverifiedTag}
        </span>
      )}
    </Tag>
  );
}

// Text from the content file: plain strings mixed with facts.
export function Rich({ parts }) {
  if (typeof parts === "string") return parts;
  return (parts ?? []).map((p, i) => (typeof p === "string" ? <span key={i}>{p}</span> : <Fact key={i} f={p} />));
}

export function Phone({ f }) {
  if (!f) return null;
  const digits = f.value.replace(/[^\d+]/g, "");
  return (
    <a className="phone" href={`tel:${digits}`} onClick={(e) => e.stopPropagation()}>
      <Fact f={f} />
    </a>
  );
}

export function MapLink({ address, label }) {
  if (!address) return null;
  const url = mapUrl(address.map ?? address.value);
  return (
    <a className="maplink" href={url} target="_blank" rel="noopener">
      {label} <span aria-hidden="true">↗</span>
    </a>
  );
}

export function Check() {
  return (
    <svg className="check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ChatIcon() {
  return (
    <svg className="chat-icon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v8a1.5 1.5 0 0 1-1.5 1.5H9l-3.6 3v-3h-.9A1.5 1.5 0 0 1 3 12.5z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M11.5 4.5L6 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// One question with instant feedback. Used by the quick checks inside lessons and by the quiz.
export function Question({ q, picked, onPick, labels }) {
  const answered = picked !== null && picked !== undefined;
  const right = answered && picked === q.correct_index;
  return (
    <div className="question">
      <h2 className="question-text">
        <Rich parts={q.question} />
      </h2>
      <div className="options" role="group">
        {q.options.map((opt, i) => {
          const state = !answered ? "" : i === q.correct_index ? "correct" : i === picked ? "wrong" : "dim";
          return (
            <button key={i} className={`option ${state}`} disabled={answered} onClick={() => onPick(i)}>
              <span className="option-mark" aria-hidden="true">
                {answered && i === q.correct_index ? <Check /> : String.fromCharCode(65 + i)}
              </span>
              <span>
                <Rich parts={opt} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="feedback-slot" aria-live="polite">
        {answered && (
          <p className={`feedback ${right ? "right" : "wrong"}`}>
            <strong>{right ? labels.correct : labels.incorrect}</strong> <Rich parts={q.feedback} />
          </p>
        )}
      </div>
    </div>
  );
}
