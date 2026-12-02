import { useApp } from "./ui.jsx";

export default function Ask() {
  const { s } = useApp();
  return (
    <div className="page">
      <h1>{s.ask.title}</h1>
      <p className="hint">{s.ask.comingSoon}</p>
    </div>
  );
}
