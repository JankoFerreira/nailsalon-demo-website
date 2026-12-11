import { useSalonData } from '../booking/useSalonData';
import { dayNames } from '../booking/time';
import type { WeekHours } from '../booking/types';
import { mapsLink, telLink } from '../lib/whatsapp';
import { ArrowIcon, PhoneIcon, PinIcon } from './Icons';

/** Groups days with identical hours: "Mon – Fri 09:00 – 18:00". */
function groupHours(hours: WeekHours) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const rows: { days: string; time: string }[] = [];
  let run: number[] = [];
  const label = (d: number) => {
    const h = hours[d];
    return h ? `${h.open} – ${h.close}` : 'Closed';
  };
  const flush = () => {
    if (!run.length) return;
    const first = dayNames[run[0]];
    const last = dayNames[run[run.length - 1]];
    rows.push({ days: run.length > 1 ? `${first} – ${last}` : first, time: label(run[0]) });
    run = [];
  };
  for (const d of order) {
    if (run.length && label(run[run.length - 1]) !== label(d)) flush();
    run.push(d);
  }
  flush();
  return rows;
}

export function Locations({ onBook }: { onBook: (studioId: string) => void }) {
  const { studios } = useSalonData();
  return (
    <section className="locations section" id="locations" aria-labelledby="locations-title">
      <span className="watermark" aria-hidden="true">Visit</span>
      <div className="section-head section-head--split" data-reveal>
        <div>
          <p className="eyebrow">Our studios</p>
          <h2 id="locations-title">Two beauty rooms. One standard.</h2>
        </div>
        <p className="section-intro">The full Aurelia experience, between city light and coastal air.</p>
      </div>

      <div className="location-grid">
        {studios.map((studio) => (
          <article className="location-card" key={studio.id} data-reveal>
            <p className="eyebrow">{studio.region}</p>
            <h3>{studio.name}</h3>
            <address>{studio.address}</address>
            <dl>
              {groupHours(studio.hours).map((row) => (
                <div key={row.days}>
                  <dt>{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
            <p className="location-note">{studio.parking}</p>
            <div className="location-actions">
              <button type="button" className="button button--wine" onClick={() => onBook(studio.id)} data-cursor="Book">
                Book here <ArrowIcon />
              </button>
              <a className="icon-link" href={mapsLink(studio.address)} target="_blank" rel="noreferrer" data-cursor="Map">
                <PinIcon /> Directions
              </a>
              <a className="icon-link" href={telLink(studio.phone)} data-cursor="Call">
                <PhoneIcon /> {studio.phone}
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
