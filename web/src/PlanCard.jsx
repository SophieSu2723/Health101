import { useEffect } from "react";
import { Fact, Phone, MapLink, useApp } from "./ui.jsx";

// The reference a student keeps after onboarding. Everything shown here arrives from the
// server as facts copied out of data/. Laid out to fit one frame without scrolling.
export default function PlanCard({ card, record }) {
  const { s } = useApp();
  const p = s.plan;

  useEffect(() => {
    record({ planCardViewed: true });
  }, [record]);

  const { phones } = card;
  const urgent = card.urgentCare[0];
  const primaryAddress = card.primaryCare?.address ?? card.primaryCare?.locations?.[0]?.address ?? null;
  const places = [
    { label: p.urgentCare, place: urgent, address: urgent?.address },
    { label: p.emergency, place: card.emergency, address: card.emergency?.address },
    { label: p.primaryCare, place: card.primaryCare, address: primaryAddress },
  ].filter((x) => x.place);
  const calls = [
    { label: p.callEmergency, phone: phones.emergency?.phone },
    { label: p.callAnytime, phone: phones.anytime?.phone },
    { label: p.callBenefits, phone: phones.benefits?.phone },
    { label: p.callNetwork, phone: phones.network?.phone },
  ].filter((x) => x.phone);

  return (
    <div className="page plan">
      <header className="plan-head">
        <div>
          <p className="eyebrow light">{p.title}</p>
          <h1>{card.planName}</h1>
          <p className="plan-meta">
            {card.campus} · {card.planYear} · {p.administeredBy} <Fact f={card.administrator} />
          </p>
        </div>
        <dl className="plan-stats">
          <div>
            <dt>{p.deductible}</dt>
            <dd>
              <Fact f={card.deductible.inNetwork} /> <span className="unit">{p.deductibleIn}</span>
            </dd>
            <dd className="sub">
              <Fact f={card.deductible.outOfNetwork} /> {p.deductibleOut}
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

      <div className="plan-body">
      <section className="panel">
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

      <div className="plan-side">
      <section className="panel">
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
                  <Fact f={address} /> <MapLink address={address} label={p.map} />
                </p>
              )}
              <p className="place-line">
                <Phone f={place.phone} />
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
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
      </div>

      <p className="fineprint sources">
        {p.sources}:{" "}
        {card.sources.map((src, i) => (
          <span key={src.url}>
            {i > 0 && ", "}
            <a href={src.url} target="_blank" rel="noopener">
              {src.title}
            </a>
          </span>
        ))}
      </p>
    </div>
  );
}
