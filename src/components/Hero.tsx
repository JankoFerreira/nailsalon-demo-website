import { business, images } from '../data/site';
import { Stars } from './Icons';

export function Hero() {
  return (
    <section className="hero" id="top" aria-label="Welcome">
      <picture className="hero-media">
        <source media="(max-width: 700px)" srcSet={images.heroSmall} />
        <img src={images.hero} alt="" fetchPriority="high" decoding="async" />
      </picture>
      <div className="hero-shade" aria-hidden="true" />

      <div className="hero-copy">
        <p className="hero-kicker">Cape Town · Ballito · Est. {business.established}</p>
        <h1 className="hero-title">
          <span>Aurelia</span>
          <small>Beauty House</small>
        </h1>
        <p className="hero-subtitle">
          Lashes, brows &amp; nails, <em>held with intention.</em>
        </p>
        <div className="hero-cta">
          <a className="button button--gold" href="#book" data-cursor="Book">
            Book your appointment
          </a>
          <a className="button button--ghost" href="#services" data-cursor="Menu">
            View prices
          </a>
        </div>
        <p className="hero-rating">
          <Stars className="stars" />
          <span>
            <strong>{business.rating}</strong> from {business.visits} verified visits
          </span>
        </p>
      </div>

      <div className="hero-seal" aria-hidden="true">
        <span>A</span>
        <svg viewBox="0 0 120 120">
          <defs>
            <path id="seal-circle" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
          </defs>
          <text>
            <textPath href="#seal-circle">Considered beauty · South Africa · </textPath>
          </text>
        </svg>
      </div>

      <a className="hero-scroll" href="#promise" aria-label="Scroll to content">
        <span />
        Scroll
      </a>
    </section>
  );
}
