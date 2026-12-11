import { useEffect, useState } from 'react';
import { business, images, reviews } from '../data/site';
import { ArrowIcon, Stars } from './Icons';

const INTERVAL = 6000;

export function Reviews() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const review = reviews[active];

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % reviews.length), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [active, paused]);

  const go = (dir: number) => setActive((i) => (i + dir + reviews.length) % reviews.length);

  return (
    <section
      className="reviews"
      aria-labelledby="reviews-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="reviews-media" data-reveal>
        <img src={images.reviews} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="reviews-panel section">
        <span className="watermark" aria-hidden="true">Loved</span>
        <p className="eyebrow" data-reveal>Client stories</p>
        <h2 id="reviews-title" data-reveal>Kind words.</h2>

        <figure className="review-card" key={active} aria-live="polite">
          <Stars className="stars" />
          <blockquote>“{review.quote}”</blockquote>
          <figcaption>
            <strong>{review.author}</strong>
            <span>{review.detail}</span>
          </figcaption>
        </figure>

        <div className="review-controls">
          <button type="button" onClick={() => go(-1)} aria-label="Previous review" data-cursor="Prev">
            <ArrowIcon className="flip" />
          </button>
          <div className="review-dots" role="group" aria-label="Choose a review">
            {reviews.map((item, index) => (
              <button
                type="button"
                key={item.author}
                aria-label={`Review ${index + 1} of ${reviews.length}`}
                aria-current={active === index}
                className={active === index ? 'is-active' : ''}
                onClick={() => setActive(index)}
              >
                {active === index && !paused && <span style={{ animationDuration: `${INTERVAL}ms` }} />}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go(1)} aria-label="Next review" data-cursor="Next">
            <ArrowIcon />
          </button>
        </div>
        <p className="rating-note">
          Rated <strong>{business.rating}</strong> across {business.visits} verified appointments
        </p>
      </div>
    </section>
  );
}
