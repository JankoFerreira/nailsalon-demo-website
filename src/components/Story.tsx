import { business, images } from '../data/site';
import { ArrowIcon } from './Icons';

export function Story() {
  return (
    <section className="story section" id="about" aria-labelledby="story-title">
      <span className="watermark" aria-hidden="true">Intention</span>
      <div className="story-media" data-reveal>
        <img src={images.story} alt="The bright Aurelia studio with treatment beds and Table Mountain views" loading="lazy" decoding="async" />
        <div className="story-badge">
          <strong>{new Date().getFullYear() - business.established}+</strong>
          <span>years of considered beauty</span>
        </div>
      </div>
      <div className="story-copy" data-reveal>
        <p className="eyebrow">Founded by {business.founder}</p>
        <h2 id="story-title">Beauty work that notices you before it changes you.</h2>
        <p>
          Aurelia began as one light-filled room above Kloof Street: a slower kind of beauty studio where
          technique matters as much as how the hour feels. {business.founder} built it around measured
          artistry, honest advice and results that still look like you.
        </p>
        <p>
          We remember your preferred curl, your brow tint, your nail shape and how you take your tea. Every
          treatment begins with a real consultation and ends with care notes made for you.
        </p>
        <p>Today, the same standard lives in Cape Town and Ballito. Both rooms are intimate, appointment-led and deliberately unhurried.</p>
        <a className="text-link" href="#services">
          Explore treatments <ArrowIcon />
        </a>
      </div>
    </section>
  );
}
