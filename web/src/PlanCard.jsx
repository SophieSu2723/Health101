import { useEffect } from "react";
import { Fact, Phone, MapLink, useApp } from "./ui.jsx";

// Everything shown here arrives from the server as facts copied out of data/.
export default function PlanCard({ card, record, go }) {
  const { s } = useApp();
  const p = s.plan;

  useEffect(() => {
    record({ planCardViewed: true });
  }, [record]);

  const { phones } = card;

  return (
    <div className="page plan">
      <section className="idcard">
        <div>
          <p className="eyebrow light">{p.title}</p>
          <h1>{card.planName}</h1>
          <p className="idcard-meta">
            {card.planYear} · {card.planType} · {p.administeredBy} <Fact f={card.administrator} />
          </p>
        </div>
        <dl className="idcard-stats">
          <div>
            <dt>{p.deductible}</dt>
            <dd>
              <Fact f={card.deductible.inNetwork} /> <span className="unit">{p.deductibleIn}</span>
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
      </section>

      <div className="plan-grid">
        <section className="panel costs">
          <h2 className="section-title">{p.costsTitle}</h2>
          <p className="hint">{p.costsHint}</p>
          <table className="cost-table">
            <thead>
              <tr>
                <th scope="col">{p.service}</th>
                <th scope="col">{p.youPay}</th>
              </tr>
            </thead>
            <tbody>
              {card.costs
                .filter((c) => !c.missing)
                .map((c) => (
                  <tr key={c.id}>
                    <th scope="row">
                      {c.service}
                      {c.notes && (
                        <span className="row-note">
                          <Fact f={c.notes} />
                        </span>
                      )}
                    </th>
                    <td>
                      <Fact f={c.inNetwork} className="price" />
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>

        <div className="plan-side">
          <section className="panel call">
            <h2 className="section-title">{p.callTitle}</h2>
            <ul className="call-list">
              {phones.emergency && (
                <li className="call-911">
                  <span className="call-name">{phones.emergency.useFor}</span>
                  <Phone f={phones.emergency.phone} />
                </li>
              )}
              {phones.anytime && (
                <li>
                  <span className="call-name">{phones.anytime.name}</span>
                  <Phone f={phones.anytime.phone} />
                  <span className="call-use">{phones.anytime.useFor}</span>
                </li>
              )}
              {phones.benefits && (
                <li>
                  <span className="call-name">{phones.benefits.name}</span>
                  <Phone f={phones.benefits.phone} />
                  {phones.benefits.email && (
                    <a className="email" href={`mailto:${phones.benefits.email.value}`}>
                      <Fact f={phones.benefits.email} />
                    </a>
                  )}
                  <span className="call-use">{phones.benefits.useFor}</span>
                </li>
              )}
              {phones.network && (
                <li>
                  <span className="call-name">{phones.network.name}</span>
                  <Phone f={phones.network.phone} />
                  <span className="call-use">{phones.network.useFor}</span>
                </li>
              )}
            </ul>
          </section>

          <section className="panel basics">
            <h2 className="section-title">{p.basicsTitle}</h2>
            <dl className="basics-list">
              <div>
                <dt>{p.deductible}</dt>
                <dd>
                  <Fact f={card.deductible.inNetwork} className="price" /> {p.deductibleIn},{" "}
                  <Fact f={card.deductible.outOfNetwork} className="price" /> {p.deductibleOut}
                  <span className="def">{card.deductible.definition}</span>
                  <span className="def">
                    {p.notSubject}: {card.deductible.notSubject.join(", ")}
                  </span>
                </dd>
              </div>
              <div>
                <dt>{p.oop}</dt>
                <dd>
                  <Fact f={card.outOfPocketLimit.inNetwork} className="price" />
                  <span className="def">{card.outOfPocketLimit.definition}</span>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <section className="panel where">
        <h2 className="section-title">{p.whereTitle}</h2>
        <p className="hint">{card.campusNote}</p>
        <div className="where-grid">
          <div>
            <h3>{p.urgentCare}</h3>
            <ul className="places">
              {card.urgentCare.map((u, i) => (
                <Place key={i} place={u} mapLabel={p.map} />
              ))}
            </ul>
          </div>
          <div>
            <h3>{p.emergency}</h3>
            <ul className="places">{card.emergency && <Place place={card.emergency} mapLabel={p.map} showNote />}</ul>
            <h3>{p.primaryCare}</h3>
            <ul className="places">
              <li className="place">
                <strong>
                  <Fact f={card.primaryCare.name} />
                </strong>
                <Phone f={card.primaryCare.phone} />
                {card.primaryCare.tip && (
                  <span className="place-note">
                    <Fact f={card.primaryCare.tip} />
                  </span>
                )}
                {card.primaryCare.locations?.map((loc, i) => (
                  <span key={i} className="place-line">
                    <Fact f={loc.address} />
                    {loc.travel && (
                      <>
                        {" "}
                        (<Fact f={loc.travel} />)
                      </>
                    )}
                  </span>
                ))}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className="actions spread">
        <p className="sources">
          {p.sources}:{" "}
          {card.sources.map((src, i) => (
            <span key={src.url}>
              {i > 0 && "; "}
              <a href={src.url} target="_blank" rel="noopener">
                {src.title} <span aria-hidden="true">↗</span>
              </a>
            </span>
          ))}
        </p>
        <button className="btn primary" onClick={() => go("ask")}>
          {p.toAsk}
        </button>
      </div>
    </div>
  );
}

function Place({ place, mapLabel, showNote }) {
  return (
    <li className="place">
      <strong>
        <Fact f={place.name} />
      </strong>
      <span className="place-line">
        <Fact f={place.address} /> <MapLink address={place.address} label={mapLabel} />
      </span>
      <Phone f={place.phone} />
      {showNote && place.note && (
        <span className="place-note">
          <Fact f={place.note} />
        </span>
      )}
    </li>
  );
}
