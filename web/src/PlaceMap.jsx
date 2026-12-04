import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContext, useApp, useMap, mapUrl } from "./ui.jsx";

// The in-app map. Every pin is a place from data/: the server sends the list (name, address,
// phone, travel time, coordinates), and nothing here adds a place of its own. The background
// tiles come from this app's own server (server/tiles.mjs), not from a map company.

const NYC = [
  [40.5, -74.2],
  [40.95, -73.65],
];

const pinIcon = (label, selected) =>
  L.divIcon({
    className: "pin-wrap",
    html: `<span class="pin${selected ? " is-selected" : ""}">${label}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

const campusIcon = (label) =>
  L.divIcon({
    className: "pin-wrap",
    html: `<span class="pin-campus-dot"></span><span class="pin-campus">${label}</span>`,
    iconSize: [70, 40],
    iconAnchor: [35, 7],
  });

// places: the pins, numbered in this order. selectedId: the highlighted one.
export function PlaceMap({ campus, places, selectedId, onSelect, className = "" }) {
  const { s } = useApp();
  const el = useRef(null);
  const state = useRef({ map: null, markers: new Map() });
  const key = places.map((p) => p.id).join(",");

  useEffect(() => {
    const map = L.map(el.current, {
      minZoom: 11,
      maxZoom: 17,
      maxBounds: NYC,
      maxBoundsViscosity: 1,
      scrollWheelZoom: false,
      zoomSnap: 0.5,
    });
    map.attributionControl.setPrefix(false);
    L.tileLayer("tiles/{z}/{x}/{y}.png", {
      minZoom: 11,
      maxZoom: 17,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);

    L.marker([campus.lat, campus.lon], { icon: campusIcon(s.map.campus), interactive: false, keyboard: false, zIndexOffset: -100 }).addTo(map);
    const markers = new Map();
    places.forEach((p, i) => {
      const marker = L.marker([p.lat, p.lon], { icon: pinIcon(i + 1, false), title: p.name, alt: p.name, keyboard: false }).addTo(map);
      marker.on("click", () => onSelectRef.current?.(p.id));
      markers.set(p.id, { marker, label: i + 1 });
    });
    const fit = () => map.fitBounds(L.latLngBounds([[campus.lat, campus.lon], ...places.map((p) => [p.lat, p.lon])]), { padding: [34, 34], maxZoom: 15 });
    fit();
    state.current = { map, markers };

    // The box can change size after it is first drawn (a dialog opening, a phone rotating).
    let fitted = false;
    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      if (!fitted && el.current?.clientHeight > 40) {
        fitted = true;
        fit();
      }
    });
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.remove();
      state.current = { map: null, markers: new Map() };
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, campus.lat, campus.lon]);

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const { map, markers } = state.current;
    if (!map) return;
    for (const [id, { marker, label }] of markers) {
      const on = id === selectedId;
      marker.setIcon(pinIcon(label, on));
      marker.setZIndexOffset(on ? 500 : 0);
    }
    const sel = markers.get(selectedId);
    if (sel && !map.getBounds().pad(-0.1).contains(sel.marker.getLatLng())) map.panTo(sel.marker.getLatLng());
  }, [selectedId, key]);

  return <div ref={el} className={`placemap ${className}`} role="img" aria-label={s.map.mapLabel(places.length)} />;
}

function Pin() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <path d="M8 1.5a4.6 4.6 0 0 0-4.6 4.6c0 3.3 4.6 8.4 4.6 8.4s4.6-5.1 4.6-8.4A4.6 4.6 0 0 0 8 1.5zm0 6.3a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="currentColor" />
    </svg>
  );
}

// What the data says about one place: address, how far, how you get seen, and links.
function SpotFacts({ p, showHours = true }) {
  const { s } = useApp();
  const m = s.map;
  const digits = p.phone ? p.phone.replace(/[^\d+]/g, "") : "";
  return (
    <>
      <p className="spot-addr">{p.address}</p>
      <p className="spot-travel">
        {p.travel && <span className="spot-mins">{p.travel}</span>}
        {p.miles !== undefined && <span className="spot-miles">{m.miles(p.miles)}</span>}
      </p>
      {p.walkIn && (
        <p className="spot-more">
          <strong>{m.walkIn}</strong> {p.walkIn}
        </p>
      )}
      {showHours && p.hours && (
        <p className="spot-more">
          <strong>{m.hours}</strong> {p.hours}
        </p>
      )}
      {showHours && p.directions && <p className="spot-more">{p.directions}</p>}
      <p className="spot-links">
        {p.phone && digits.length >= 7 && (
          <a className="phone" href={`tel:${digits}`}>
            {p.phone}
          </a>
        )}
        <a className="maplink" href={mapUrl(p.mapQuery)} target="_blank" rel="noopener">
          {m.openGoogle} <span aria-hidden="true">↗</span>
        </a>
      </p>
    </>
  );
}

// The same places as a list. This is the part that always works, with or without map tiles.
// compact: names and travel times only. The details of the selected place are shown elsewhere.
export function PlaceList({ places, selectedId, onSelect, compact = false }) {
  const { s } = useApp();
  const m = s.map;
  return (
    <ol className={`placelist ${compact ? "is-compact" : ""}`}>
      {places.map((p, i) => {
        const on = p.id === selectedId;
        return (
          <li key={p.id} className={`spot ${on ? "is-selected" : ""}`}>
            <button className="spot-pick" onClick={() => onSelect?.(p.id)} aria-pressed={on}>
              <span className="spot-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="spot-name">{p.name}</span>
            </button>
            <div className="spot-body">
              {p.nearest && <p className="spot-tag">{m.closest}</p>}
              {compact ? p.travel && <p className="spot-mins">{p.travel}</p> : <SpotFacts p={p} showHours={on} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Map and list side by side, sharing one selection. In the compact form (lesson screens) the
// selected place's details sit under the map, so the list stays short and nothing scrolls.
export function PlacesView({ places, initialId, compact = false }) {
  const { map } = useMap();
  const [selected, setSelected] = useState(initialId ?? places[0]?.id);
  const listRef = useRef(null);
  useEffect(() => setSelected(initialId ?? places[0]?.id), [initialId, places]);
  useEffect(() => {
    if (!compact) listRef.current?.querySelector(".spot.is-selected")?.scrollIntoView({ block: "nearest" });
  }, [selected, compact]);
  if (!map || !places.length) return null;
  const current = places.find((p) => p.id === selected) ?? places[0];
  const number = places.indexOf(current) + 1;
  return (
    <div className={`placesview ${compact ? "is-compact" : ""}`}>
      {compact ? (
        <div className="placesview-left">
          <PlaceMap campus={map.campus} places={places} selectedId={current.id} onSelect={setSelected} />
          <div className="spot-detail" aria-live="polite">
            <p className="spot-detail-name">
              <span className="spot-num" aria-hidden="true">
                {number}
              </span>
              {current.name}
            </p>
            <SpotFacts p={current} />
          </div>
        </div>
      ) : (
        <PlaceMap campus={map.campus} places={places} selectedId={current.id} onSelect={setSelected} />
      )}
      <div className="placesview-list" ref={listRef}>
        <PlaceList places={places} selectedId={current.id} onSelect={setSelected} compact={compact} />
      </div>
    </div>
  );
}

// A lesson screen that shows every place of one kind.
export function GroupMap({ group, select }) {
  const { map } = useMap();
  const places = useMemo(() => (map?.places ?? []).filter((p) => p.group === group), [map, group]);
  const initial = select === "nearest" ? places.find((p) => p.nearest)?.id : undefined;
  return <PlacesView places={places} initialId={initial} compact />;
}

// Under a chat answer: the places the answer named, as pins, with a link each.
export function MapBubble({ ids }) {
  const { s } = useApp();
  const { map, openPlaces } = useMap();
  const places = useMemo(() => ids.map((id) => map?.places.find((p) => p.id === id)).filter(Boolean), [ids, map]);
  const [selected, setSelected] = useState(places[0]?.id);
  if (!map || !places.length) return null;
  return (
    <div className="mapbubble">
      <PlaceMap campus={map.campus} places={places} selectedId={selected} onSelect={setSelected} />
      <ol className="mapbubble-list">
        {places.map((p, i) => (
          <li key={p.id} className={p.id === selected ? "is-selected" : ""}>
            <button className="mapbubble-pick" onClick={() => setSelected(p.id)} aria-pressed={p.id === selected}>
              <span className="spot-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="mapbubble-text">
                <span className="spot-name">{p.name}</span>
                {p.travel && <span className="spot-mins">{p.travel}</span>}
              </span>
            </button>
            <a className="maplink" href={mapUrl(p.mapQuery)} target="_blank" rel="noopener" aria-label={`${s.map.openGoogle}: ${p.name}`}>
              {s.map.google} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ol>
      <button className="mapbubble-more" onClick={() => openPlaces(ids, selected)}>
        <Pin /> {s.map.bigger}
      </button>
    </div>
  );
}

function MapModal({ view, onClose }) {
  const { s } = useApp();
  const { map } = useMap();
  const m = s.map;
  const close = useRef(null);
  const places = useMemo(() => view.ids.map((id) => map.places.find((p) => p.id === id)).filter(Boolean), [view, map]);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  if (!places.length) return null;
  return (
    <div className="map-overlay" onClick={onClose}>
      <section className="map-dialog" role="dialog" aria-modal="true" aria-label={view.title} onClick={(e) => e.stopPropagation()}>
        <header className="map-dialog-head">
          <h2>{view.title}</h2>
          <button ref={close} className="btn ghost" onClick={onClose}>
            {m.close}
          </button>
        </header>
        <PlacesView places={places} initialId={view.selected} />
        <p className="map-note">{m.note}</p>
      </section>
    </div>
  );
}

// Holds which map is open. Put <MapHost /> where the dialog should appear.
export function MapProvider({ map, children }) {
  const { s } = useApp();
  const [view, setView] = useState(null);
  const openPlace = useCallback(
    (id) => {
      const place = map?.places.find((p) => p.id === id);
      if (!place) return false;
      const ids = map.places.filter((p) => p.group === place.group).map((p) => p.id);
      setView({ ids, selected: id, title: s.map.groups[place.group] ?? s.map.title });
      return true;
    },
    [map, s],
  );
  const openPlaces = useCallback((ids, selected) => setView({ ids, selected: selected ?? ids[0], title: s.map.title }), [s]);
  const close = useCallback(() => setView(null), []);
  const value = useMemo(() => ({ map, view, openPlace, openPlaces, close }), [map, view, openPlace, openPlaces, close]);
  return <MapContext.Provider value={value}>{children}</MapContext.Provider>;
}

export function MapHost() {
  const { view, close, map } = useMap();
  if (!view || !map) return null;
  return <MapModal view={view} onClose={close} />;
}
