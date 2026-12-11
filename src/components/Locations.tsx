import { studios } from '../data/site';
import { mapsLink, telLink } from '../lib/whatsapp';
import { ArrowIcon, PhoneIcon, PinIcon } from './Icons';

export function Locations({ onBook }: { onBook: (studioId: string) => void }) {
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
              {studio.hours.map((row) => (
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
