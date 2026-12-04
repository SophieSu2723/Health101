import { useEffect, useMemo, useState } from "react";
import { getBootstrap } from "./api.js";
import { strings } from "./strings.js";
import { AppContext, ChatIcon, Fact, Phone } from "./ui.jsx";
import { MapProvider, MapHost } from "./PlaceMap.jsx";
import { ChatThread } from "./Chat.jsx";
import "./mobile.css";

// The mobile app demo, at /app. It is chat first: it opens on a new chat, past chats are one
// tap away, and the plan card is a second tab. On a wide screen it is drawn inside a phone
// frame; on a real phone it fills the screen.
//
// Chats are kept in this page's memory only. The list starts with example conversations from
// content/mobile-sample-chats.json, and everything asked here is gone when the page reloads.

const flat = (parts) => (typeof parts === "string" ? parts : (parts ?? []).map((p) => (typeof p === "string" ? p : (p.value ?? ""))).join(""));

const Icon = ({ d, size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ICONS = {
  menu: "M4 7h16M4 12h16M4 17h10",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  card: "M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5zM4 10.5h16M7.5 14.5h4",
  gear: "M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
  chevron: "M9 6l6 6-6 6",
};

function MobilePlan({ card }) {
  const s = strings.en;
  const p = s.plan;
  const { phones } = card;
  const urgent = card.urgentCare[0];
  const places = [
    { label: p.urgentCare, place: urgent, address: urgent?.address },
    { label: p.emergency, place: card.emergency, address: card.emergency?.address },
    { label: p.primaryCare, place: card.primaryCare, address: card.primaryCare?.address ?? card.primaryCare?.locations?.[0]?.address ?? null },
  ].filter((x) => x.place);
  const calls = [
    { label: p.callEmergency, phone: phones.emergency?.phone },
    { label: p.callAnytime, phone: phones.anytime?.phone },
    { label: p.callBenefits, phone: phones.benefits?.phone },
    { label: p.callNetwork, phone: phones.network?.phone },
  ].filter((x) => x.phone);

  return (
    <div className="m-plan">
      <header className="m-plan-head">
        <p className="eyebrow light">{s.mobile.planIntro}</p>
        <h1>{card.planName}</h1>
        <p className="plan-meta">
          {card.campus} · {card.planYear}
        </p>
        <dl className="m-stats">
          <div>
            <dt>{p.deductible}</dt>
            <dd>
              <Fact f={card.deductible.inNetwork} />
            </dd>
          </div>
          <div>
            <dt>{p.oop}</dt>
            <dd>
              <Fact f={card.outOfPocketLimit.inNetwork} />
            </dd>
          </div>
          <div>
            <dt>{p.referral}</dt>
            <dd className="small">
              <Fact f={card.referral} />
            </dd>
          </div>
        </dl>
      </header>

      <section className="m-section">
        <h2 className="plan-label">{p.costsTitle}</h2>
        <dl className="costs">
          {card.costs
            .filter((c) => !c.missing)
            .map((c) => (
              <div key={c.id}>
                <dt>{p.services[c.id] ?? c.service}</dt>
                <dd>
                  <Fact f={c.inNetwork} />
                </dd>
              </div>
            ))}
        </dl>
      </section>

      <section className="m-section">
        <h2 className="plan-label">{p.whereTitle}</h2>
        <div className="places">
          {places.map(({ label, place, address }) => (
            <div className="place" key={label}>
              <p className="place-kind">{label}</p>
              <p className="place-name">
                <Fact f={place.name} />
              </p>
              {address && (
                <p className="place-line">
                  <Fact f={address} />
                </p>
              )}
              <p className="place-line">
                <Phone f={place.phone} />
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="m-section">
        <h2 className="plan-label">{p.callTitle}</h2>
        <div className="calls">
          {calls.map(({ label, phone }) => (
            <div className="call" key={label}>
              <p className="place-kind">{label}</p>
              <Phone f={phone} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function Mobile() {
  const s = strings.en;
  const m = s.mobile;
  const [boot, setBoot] = useState(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState("chat"); // chat | plan
  const [drawer, setDrawer] = useState(false);
  const [settings, setSettings] = useState(false);
  const [chats, setChats] = useState([]); // newest first; sample chats are added once loaded
  const [activeId, setActiveId] = useState("new-1");
  const [counter, setCounter] = useState(1);

  useEffect(() => {
    document.title = "Health101 app";
    getBootstrap()
      .then((b) => {
        setBoot(b);
        setChats(
          (b.sampleChats ?? []).map((c) => ({
            id: c.id,
            when: flat(c.when),
            sample: true,
            messages: [
              { role: "student", text: flat(c.question) },
              // An example answer that gives a place's street address gets the same map as a live one.
              {
                role: "health101",
                text: flat(c.answer),
                places: (b.map?.places ?? []).filter((p) => flat(c.answer).includes(p.address.split(",")[0].split(" (")[0])).slice(0, 4).map((p) => p.id),
              },
            ],
          })),
        );
      })
      .catch(() => setError(true));
  }, []);

  const ctx = useMemo(() => ({ mode: boot?.mode ?? "demo", s }), [boot, s]);

  if (error || !boot) {
    return (
      <div className="m-stage">
        <div className="m-phone">
          <div className="state" role={error ? "alert" : "status"}>
            <p>{error ? s.loadError : s.loading}</p>
          </div>
        </div>
      </div>
    );
  }

  const { student, planCard } = boot;
  const initials = student.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const active = chats.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];
  // The first question turns the blank chat into an entry in the list.
  const setMessages = (updater) =>
    setChats((prev) => {
      const found = prev.some((c) => c.id === activeId);
      if (found) return prev.map((c) => (c.id === activeId ? { ...c, messages: updater(c.messages) } : c));
      const next = updater([]);
      return next.length ? [{ id: activeId, when: null, sample: false, messages: next }, ...prev] : prev;
    });

  const newChat = () => {
    const n = counter + 1;
    setCounter(n);
    setActiveId(`new-${n}`);
    setTab("chat");
    setDrawer(false);
  };
  const openChat = (id) => {
    setActiveId(id);
    setTab("chat");
    setDrawer(false);
  };

  const title = (c) => c.messages.find((x) => x.role === "student")?.text ?? m.newChat;
  const todays = chats.filter((c) => !c.sample);
  const earlier = chats.filter((c) => c.sample);

  return (
    <AppContext.Provider value={ctx}>
      <MapProvider map={boot.map}>
      <div className="m-stage">
        <div className="m-about">
          <p className="m-about-title">{m.caption}</p>
          <p>{m.captionDetail}</p>
          <a href="./">{m.course}</a>
        </div>

        <div className="m-phone">
          <div className="m-status" aria-hidden="true">
            <span>9:41</span>
            <span className="m-status-right">
              <i className="m-signal" />
              <i className="m-battery" />
            </span>
          </div>

          <header className="m-head">
            <button className="m-icon" onClick={() => setDrawer(true)} aria-label={m.openChats}>
              <Icon d={ICONS.menu} />
            </button>
            <div className="m-title">
              <strong>{s.brand}</strong>
              <span>{tab === "chat" ? m.tagline : m.tabPlan}</span>
            </div>
            <button className="m-icon" onClick={newChat} aria-label={m.newChat}>
              <Icon d={ICONS.plus} />
            </button>
            <button className="m-avatar" onClick={() => setSettings(true)} aria-label={`${m.account}: ${student.name}`}>
              {initials}
            </button>
          </header>

          <div className="m-body">
            {tab === "chat" ? (
              <div className="m-chat">
                <ChatThread key={activeId} student={student} messages={messages} setMessages={setMessages} autoFocus={false} />
              </div>
            ) : (
              <MobilePlan card={planCard} />
            )}
          </div>

          <nav className="m-tabs" aria-label={s.brand}>
            <button className={tab === "chat" ? "current" : ""} aria-current={tab === "chat" ? "page" : undefined} onClick={() => setTab("chat")}>
              <ChatIcon />
              {m.tabChat}
            </button>
            <button className={tab === "plan" ? "current" : ""} aria-current={tab === "plan" ? "page" : undefined} onClick={() => setTab("plan")}>
              <Icon d={ICONS.card} size={20} />
              {m.tabPlan}
            </button>
          </nav>

          {drawer && (
            <div className="m-overlay" onClick={() => setDrawer(false)}>
              <aside className="m-drawer" role="dialog" aria-label={m.chats} onClick={(e) => e.stopPropagation()}>
                <div className="m-drawer-head">
                  <strong>{m.chats}</strong>
                  <button className="m-icon" onClick={() => setDrawer(false)} aria-label={m.closeChats}>
                    <Icon d={ICONS.close} size={20} />
                  </button>
                </div>
                <button className="m-new" onClick={newChat}>
                  <Icon d={ICONS.plus} size={18} />
                  {m.newChat}
                </button>

                <div className="m-chatlist">
                  <p className="m-group">{m.today}</p>
                  {todays.length === 0 && <p className="m-empty">{m.noChatsToday}</p>}
                  {todays.map((c) => (
                    <button key={c.id} className={`m-chatrow ${c.id === activeId ? "current" : ""}`} onClick={() => openChat(c.id)}>
                      <span className="m-chatrow-title">{title(c)}</span>
                    </button>
                  ))}
                  <p className="m-group">{m.earlier}</p>
                  {earlier.map((c) => (
                    <button key={c.id} className={`m-chatrow ${c.id === activeId ? "current" : ""}`} onClick={() => openChat(c.id)}>
                      <span className="m-chatrow-title">{title(c)}</span>
                      <span className="m-chatrow-when">{c.when}</span>
                    </button>
                  ))}
                </div>

                <button
                  className="m-account"
                  onClick={() => {
                    setDrawer(false);
                    setSettings(true);
                  }}
                >
                  <span className="m-avatar" aria-hidden="true">
                    {initials}
                  </span>
                  <span className="m-account-text">
                    <strong>{student.name}</strong>
                    <span>{planCard.campus}</span>
                  </span>
                  <Icon d={ICONS.gear} size={20} />
                  <span className="sr-only">{m.settings}</span>
                </button>
              </aside>
            </div>
          )}

          {settings && (
            <div className="m-overlay sheet" onClick={() => setSettings(false)}>
              <section className="m-sheet" role="dialog" aria-label={m.settings} onClick={(e) => e.stopPropagation()}>
                <div className="m-sheet-head">
                  <strong>{m.settings}</strong>
                  <button className="m-done" onClick={() => setSettings(false)}>
                    {m.done}
                  </button>
                </div>
                <div className="m-profile">
                  <span className="m-avatar large" aria-hidden="true">
                    {initials}
                  </span>
                  <div>
                    <p className="m-profile-label">{m.signedInAs}</p>
                    <p className="m-profile-name">{student.name}</p>
                  </div>
                </div>
                <dl className="m-rows">
                  {[
                    [m.rowCampus, planCard.campus],
                    [m.rowPlan, `${planCard.planName}, ${planCard.planYear}`],
                    [m.rowLanguage, m.rowLanguageValue],
                    [m.rowNotifications, m.rowNotificationsValue],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>
                        {v}
                        <Icon d={ICONS.chevron} size={16} />
                      </dd>
                    </div>
                  ))}
                </dl>
                <button className="m-signout" disabled>
                  {m.signOut}
                </button>
                <p className="m-sheet-note">{m.settingsNote}</p>
              </section>
            </div>
          )}
          <MapHost />
        </div>
      </div>
      </MapProvider>
    </AppContext.Provider>
  );
}
