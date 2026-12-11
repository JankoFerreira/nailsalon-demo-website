import { serviceCategories, studios, images } from '../data/site';
import { whatsappLink } from '../lib/whatsapp';
import { ArrowIcon, WhatsAppIcon } from './Icons';

type Props = {
  studioId: string;
  categoryId: string;
  onStudio: (id: string) => void;
  onCategory: (id: string) => void;
};

export function Booking({ studioId, categoryId, onStudio, onCategory }: Props) {
  const studio = studios.find((s) => s.id === studioId) ?? studios[0];
  const category = serviceCategories.find((c) => c.id === categoryId) ?? serviceCategories[0];
  const message = `Hi Aurelia! I'd like to book a ${category.label.toLowerCase()} appointment at your ${studio.name} studio. When do you have availability?`;

  return (
    <section className="booking" id="book" aria-labelledby="booking-title">
      <div className="booking-media" aria-hidden="true">
        <img src={images.booking} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="booking-panel section">
        <span className="watermark" aria-hidden="true">Your hour</span>
        <p className="eyebrow" data-reveal>Book now</p>
        <h2 id="booking-title" data-reveal>Your hour is waiting.</h2>
        <p className="booking-intro" data-reveal>
          Choose a studio and treatment, then pick a time on Fresha. Instant confirmation, reminders included.
        </p>

        <div className="booking-form" data-reveal>
          <fieldset>
            <legend>1. Studio</legend>
            <div className="choice-grid">
              {studios.map((s) => (
                <label key={s.id} className={`choice${s.id === studio.id ? ' is-selected' : ''}`}>
                  <input type="radio" name="studio" value={s.id} checked={s.id === studio.id} onChange={() => onStudio(s.id)} />
                  <strong>{s.name}</strong>
                  <small>{s.region}</small>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>2. Treatment</legend>
            <div className="choice-chips">
              {serviceCategories.map((c) => (
                <label key={c.id} className={`chip${c.id === category.id ? ' is-selected' : ''}`}>
                  <input type="radio" name="category" value={c.id} checked={c.id === category.id} onChange={() => onCategory(c.id)} />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="booking-actions">
            <a className="button button--gold button--lg" href={studio.freshaUrl} target="_blank" rel="noreferrer" data-cursor="Book">
              Choose a time on Fresha <ArrowIcon />
            </a>
            <a className="button button--ghost" href={whatsappLink(message)} target="_blank" rel="noreferrer" data-cursor="Chat">
              <WhatsAppIcon /> Ask on WhatsApp
            </a>
          </div>
          <p className="booking-note">
            50% deposit for treatments over 60 min · Free changes up to 24 hours before
          </p>
        </div>
      </div>
    </section>
  );
}
