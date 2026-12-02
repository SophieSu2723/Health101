import { createContext, useContext } from "react";
import { strings } from "./strings.js";

// mode: "demo" hides the "check" notes on unverified facts, "dev" shows them.
export const AppContext = createContext({ mode: "demo", s: strings.en });
export const useApp = () => useContext(AppContext);

// One value copied from data/. The tooltip says exactly which file and field it came from.
export function Fact({ f, as: Tag = "span", className = "" }) {
  const { mode, s } = useApp();
  if (!f) return null;
  if (f.missing) return <span className="missing">{s.notOnFile}</span>;
  const showCheck = mode === "dev" && !f.verified && !f.definition;
  return (
    <Tag className={`fact ${className}`.trim()} data-file={f.file} data-path={f.path} title={`${f.file} : ${f.path}`}>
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
    <a className="phone" href={`tel:${digits}`}>
      <Fact f={f} />
    </a>
  );
}

export function MapLink({ address, label }) {
  if (!address) return null;
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.value)}`;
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
