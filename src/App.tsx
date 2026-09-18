import { useEffect, useState, type CSSProperties } from 'react';

const reviews = [
  {
    quote: '"My lash set was feather-light, full, and somehow still looked completely natural."',
    author: 'ZINHLE M.',
    detail: 'Kloof Street / Signature lash set',
  },
  {
    quote: '"The quietest, most careful brow appointment I have had in Cape Town."',
    author: 'MEGAN V.',
    detail: 'Gardens / Brow architecture',
  },
  {
    quote: '"Aurelia is my monthly pause. Warm tea, precise hands, and no rushed feeling."',
    author: 'THATO R.',
    detail: 'Kloof Street / Soft gel overlay',
  },
  {
    quote: '"My nails lasted three full weeks and the colour advice was perfect."',
    author: 'LEAH P.',
    detail: 'Ballito / Builder gel ritual',
  },
  {
    quote: '"The Ballito room feels like a little coastal retreat, but the finish is city sharp."',
    author: 'PRIYA N.',
    detail: 'Ballito / Lash lift and tint',
  },
  {
    quote: '"They noted my curl, my brow tint, and my almond milk flat white. I was sold."',
    author: 'CARMEN J.',
    detail: 'Kloof Street / Brow lamination',
  },
];

const services = [
  {
    name: 'Lash extensions',
    eyebrow: 'Aurelia classic',
    duration: '90 min',
    price: 'from R780',
    description: 'Weightless classics, soft hybrids, or airy volume mapped to your eye shape.',
    includes: ['Curl mapping', 'Lash bath', 'Aftercare kit'],
  },
  {
    name: 'Lash lifts',
    eyebrow: 'Natural elevation',
    duration: '60 min',
    price: 'from R520',
    description: 'A lifted, glossy curl for natural lashes with tint and conditioning finish.',
    includes: ['Lift consult', 'Tint polish', 'Keratin gloss'],
  },
  {
    name: 'Brow shaping',
    eyebrow: 'Face framing',
    duration: '45 min',
    price: 'from R340',
    description: 'Measured shaping, soft tint, and a clean finish that respects your natural brow.',
    includes: ['Brow mapping', 'Wax or tweeze', 'Tint blend'],
  },
  {
    name: 'Brow lamination',
    eyebrow: 'Brushed structure',
    duration: '60 min',
    price: 'from R560',
    description: 'A sleek lifted brow with flexible hold, shaping, tint, and nourishing aftercare.',
    includes: ['Lamination', 'Shape refine', 'Repair serum'],
  },
  {
    name: 'Gel overlays',
    eyebrow: 'Polished hands',
    duration: '75 min',
    price: 'from R610',
    description: 'Glossy gel overlays with careful prep, balanced structure, and tonal colour advice.',
    includes: ['Nail prep', 'Gel overlay', 'Cuticle oil'],
  },
  {
    name: 'Soft glam add-ons',
    eyebrow: 'Finishing touches',
    duration: '30 min',
    price: 'from R290',
    description: 'Small refinements before an event: brow refreshes, lash baths, nail art, and glow.',
    includes: ['Express consult', 'Targeted finish', 'Take-home notes'],
  },
];

const assetPath = (fileName: string) => `${import.meta.env.BASE_URL}assets/${fileName}`;

const galleryImages = [
  { src: assetPath('aurelia-hero-v2.png'), title: 'The Kloof room', detail: 'Cape Town light' },
  { src: assetPath('aurelia-lash-v2.png'), title: 'Lash artistry', detail: 'Mapped by hand' },
  { src: assetPath('aurelia-brows-v2.png'), title: 'Brow architecture', detail: 'Measured softly' },
  { src: assetPath('aurelia-nails-v2.png'), title: 'Tonal manicure', detail: 'Burgundy gloss' },
  { src: assetPath('aurelia-tools-v2.png'), title: 'Prepared with care', detail: 'Every tool, considered' },
  { src: assetPath('aurelia-client-v2.png'), title: 'The final look', detail: 'Still entirely you' },
];

const business = {
  name: 'Aurelia Beauty House',
  founder: 'Naledi Mokoena',
  email: 'rituals@aureliabeauty.co.za',
  phone: '+27 21 300 0418',
  whatsapp: '27213000418',
};

function AureliaDivider({ tone = 'hero' }: { tone?: 'hero' | 'lilac' | 'paper' | 'dark' | 'chrome' | 'light' | 'wine' | 'footer' }) {
  const fillPath = tone === 'wine'
    ? 'M0 0H1440V50C1320 100 1200 100 1080 50S840 0 720 50 480 100 360 50 120 0 0 50Z'
    : 'M0 100H1440V50C1320 100 1200 100 1080 50S840 0 720 50 480 100 360 50 120 0 0 50Z'

  return (
    <div className={`aurelia-divider aurelia-divider--${tone}`} aria-hidden="true">
      <svg className="divider-wave" viewBox="0 0 1440 100" preserveAspectRatio="none" role="presentation">
        <path className="divider-fill" d={fillPath} />
        <path className="divider-blend" d="M0 50C120 0 240 0 360 50S600 100 720 50 960 0 1080 50 1320 100 1440 50" />
        <path className="divider-line" d="M0 50C120 0 240 0 360 50S600 100 720 50 960 0 1080 50 1320 100 1440 50" />
      </svg>
      <span />
      <i>A</i>
      <b />
      <i>A</i>
      <span />
    </div>
  );
}

function App() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeReview, setActiveReview] = useState(0);
  const [activeService, setActiveService] = useState(0);
  const review = reviews[activeReview];
  const service = services[activeService];

  useEffect(() => {
    const updateHeader = () => setIsScrolled(window.scrollY > window.innerHeight * 0.72);

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    return () => window.removeEventListener('scroll', updateHeader);
  }, []);

  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>('[data-reveal]');
    document.body.classList.add('reveal-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    );

    revealItems.forEach((item) => observer.observe(item));

    const hash = window.location.hash;
    if (hash) {
      window.requestAnimationFrame(() => {
        document.querySelector(hash)?.scrollIntoView();
      });
    }

    return () => {
      observer.disconnect();
      document.body.classList.remove('reveal-ready');
    };
  }, []);

  useEffect(() => {
    const trail = Array.from({ length: 7 }, () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 }));

    const updatePointer = (event: PointerEvent) => {
      const point = { x: event.clientX, y: event.clientY };
      document.documentElement.style.setProperty('--cursor-x', `${point.x}px`);
      document.documentElement.style.setProperty('--cursor-y', `${point.y}px`);

      trail.unshift(point);
      trail.pop();
      trail.forEach((item, index) => {
        document.documentElement.style.setProperty(`--trail-${index}-x`, `${item.x}px`);
        document.documentElement.style.setProperty(`--trail-${index}-y`, `${item.y}px`);
      });
    };

    const updateHoverState = (event: PointerEvent) => {
      const target = event.target;
      const interactive = target instanceof Element ? target.closest<HTMLElement>('a, button, [data-cursor]') : null;
      const label = interactive?.dataset.cursor || (interactive ? 'Open' : '');
      document.documentElement.style.setProperty('--cursor-label', `"${label}"`);
      document.body.classList.toggle('cursor-has-label', Boolean(label));
      const isInteractive = Boolean(interactive);
      document.body.classList.toggle('cursor-is-hovering', isInteractive);
    };

    const clearHoverState = () => {
      document.body.classList.remove('cursor-is-hovering', 'cursor-has-label');
    };

    window.addEventListener('pointermove', updatePointer, { passive: true });
    window.addEventListener('pointerover', updateHoverState, { passive: true });
    window.addEventListener('pointerout', clearHoverState, { passive: true });

    return () => {
      window.removeEventListener('pointermove', updatePointer);
      window.removeEventListener('pointerover', updateHoverState);
      window.removeEventListener('pointerout', clearHoverState);
    };
  }, []);

  useEffect(() => {
    const reviewTimer = window.setInterval(() => {
      setActiveReview((current) => (current + 1) % reviews.length);
    }, 5200);

    return () => window.clearInterval(reviewTimer);
  }, []);

  const showReview = (direction: number) => {
    setActiveReview((current) => (current + direction + reviews.length) % reviews.length);
  };

  return (
    <main>
      <div className="cursor-aura" aria-hidden="true" />
      <div className="cursor-trail" aria-hidden="true">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} style={{ '--trail-index': index } as CSSProperties} />
        ))}
      </div>
      <div className="cursor-tool" aria-hidden="true">
        <span>A</span>
        <i />
      </div>
      <header className={`site-header ${isScrolled ? 'site-header--scrolled' : ''}`}>
        <a className="monogram" href="#top" aria-label="Aurelia Beauty House home">
          A
        </a>
        <nav aria-label="Main navigation">
          <a href="#about" data-cursor="About">About</a>
          <a href="#services" data-cursor="Menu">Services</a>
          <a href="#gallery" data-cursor="Look">Gallery</a>
          <a href="#locations" data-cursor="Visit">Locations</a>
          <a href="#contact" data-cursor="Hello">Contact</a>
        </nav>
        <a className="book-link" href="#book" data-cursor="Book">Book now</a>
      </header>

      <section className="hero" id="top">
        <div className="hero-media" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-copy">
          <p className="hero-kicker">Cape Town / Ballito / Est. 2021</p>
          <h1 className="hero-title">
            <span data-text="Aurelia">Aurelia</span>
            <small>Beauty House</small>
          </h1>
          <p className="hero-subtitle">Beauty, held with intention.</p>
          <a className="hero-book" href="#book" data-cursor="Book">Reserve your ritual</a>
        </div>
        <div className="hero-seal" aria-hidden="true">
          <span>A</span>
          <small>Considered beauty / South Africa</small>
        </div>
        <p className="hero-side-note" aria-hidden="true">Lashes / Brows / Nails</p>
        <div className="hero-scroll" aria-hidden="true">
          <span />
          <small>Scroll</small>
        </div>
      </section>

      <AureliaDivider tone="hero" />

      <section className="promise" aria-label="Aurelia promise" data-word="Ritual">
        <p className="eyebrow section-overlay-label">The Aurelia Promise</p>
        <div data-reveal>
          <blockquote>
            "The rare beauty appointment that feels both meticulous and completely unhurried."
            <cite>- AYANDA S., VERIFIED CLIENT</cite>
          </blockquote>
        </div>
        <div className="stats" aria-label="Client rating summary" data-reveal>
          <span>*****</span>
          <strong>4.9</strong>
          <small>Star rating</small>
          <strong>1k+</strong>
          <small>Verified visits</small>
          <strong>2</strong>
          <small>Studios</small>
        </div>
        <p data-reveal>Five-day finish care. Hospital-grade hygiene. Personal notes. Every visit.</p>
      </section>

      <AureliaDivider tone="lilac" />

      <section className="gallery-rail" id="gallery" aria-label="Aurelia atmosphere" data-word="Inside">
        <p className="eyebrow section-overlay-label">Inside Aurelia</p>
        <div className="rail-copy" data-reveal>
          <div>
            <span>Quiet rooms / precise hands / considered details</span>
          </div>
          <a href="#services" data-cursor="Menu">View the menu</a>
        </div>
        <div className="image-reel" data-reveal>
          <div className="image-track">
            {[...galleryImages, ...galleryImages].map((image, index) => (
              <article
                className="reel-card"
                key={`${image.title}-${index}`}
                style={{ backgroundImage: `url(${image.src})` }}
              >
                <span>{String((index % galleryImages.length) + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{image.title}</strong>
                  <small>{image.detail}</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <AureliaDivider tone="paper" />

      <section className="story" id="about" data-word="Intention">
        <p className="eyebrow section-overlay-label" data-reveal>Founded by Naledi Mokoena</p>
        <h2 data-reveal>Beauty work that notices you before it changes you.</h2>
        <div data-reveal>
          <p>
            Aurelia began as one light-filled room above Kloof Street: a slower kind of
            beauty studio where technique matters as much as how the hour feels. Founder
            Naledi Mokoena built it around measured artistry, honest advice, and beautiful
            results that still look like you.
          </p>
          <p>
            We remember your preferred curl, your brow tint, your nail shape, and how you
            take your tea. Every treatment begins with a real consultation and ends with
            care notes made for your skin, lashes, brows, or hands.
          </p>
          <p>
            Today, Aurelia brings that same considered standard to Cape Town and Ballito.
            Both rooms are intimate, appointment-led, and deliberately unhurried.
          </p>
          <a href="#book" data-cursor="Book">View the full menu <span>-&gt;</span></a>
        </div>
      </section>

      <AureliaDivider tone="dark" />

      <section className="services" id="services" data-word="Artistry">
        <p className="eyebrow section-overlay-label" data-reveal>Services</p>
        <h2 data-reveal>Soft glamour, exacting hands.</h2>
        <div className="service-experience" data-reveal>
          <div className="service-menu" role="tablist" aria-label="Aurelia service menu">
            {services.map((item, index) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeService === index}
                className={activeService === index ? 'is-active' : ''}
                key={item.name}
                onClick={() => setActiveService(index)}
                data-cursor="Select"
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{item.name}</strong>
                <small>{item.duration}</small>
              </button>
            ))}
          </div>
          <article className="service-feature" key={service.name}>
            <p>{service.eyebrow}</p>
            <h3>{service.name}</h3>
            <strong>{service.price}</strong>
            <span>{service.duration}</span>
            <p>{service.description}</p>
            <ul>
              {service.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <a href="#book" data-cursor="Book">Reserve this ritual &gt;</a>
          </article>
        </div>
      </section>

      <AureliaDivider tone="chrome" />

      <section className="reviews" aria-label="Client reviews" data-word="Loved">
        <p className="eyebrow section-overlay-label">What our clients say</p>
        <div className="review-photo" data-reveal />
        <div className="review-panel">
          <figure className="active-review" key={review.author}>
            <span>0{activeReview + 1}</span>
            <blockquote>{review.quote}</blockquote>
            <figcaption>- {review.author}, VERIFIED CLIENT</figcaption>
            <small>{review.detail}</small>
          </figure>
          <div className="review-controls">
            <button type="button" aria-label="Previous review" onClick={() => showReview(-1)} data-cursor="Prev">&lt;-</button>
            <span>{String(activeReview + 1).padStart(2, '0')} / 06</span>
            <button type="button" aria-label="Next review" onClick={() => showReview(1)} data-cursor="Next">-&gt;</button>
          </div>
          <div className="review-progress" aria-hidden="true">
            <span key={activeReview} />
          </div>
          <p className="rating">4.9 ***** across 1k+ verified appointments</p>
        </div>
      </section>

      <AureliaDivider tone="light" />

      <section className="locations" id="locations" data-word="Visit">
        <p className="eyebrow section-overlay-label" data-reveal>Find us</p>
        <h2 data-reveal>Two beauty rooms. One standard.</h2>
        <p className="locations-intro" data-reveal>
          The full Aurelia experience, between city light and coastal air.
        </p>
        <div className="location-grid">
          <article data-reveal>
            <p>Cape Town</p>
            <h3>Kloof Street</h3>
            <span>18 Palm Lane, Kloof Street, Gardens, Cape Town 8001</span>
            <dl>
              <div><dt>Mon - Fri</dt><dd>9:00 - 18:00</dd></div>
              <div><dt>Sat - Sun</dt><dd>9:00 - 16:00</dd></div>
            </dl>
            <a href="#book">Book at Kloof Street &gt;</a>
          </article>
          <article data-reveal>
            <p>KwaZulu-Natal</p>
            <h3>Ballito</h3>
            <span>7 Coral House, Compensation Beach Road, Ballito 4420</span>
            <dl>
              <div><dt>Mon - Fri</dt><dd>9:30 - 18:30</dd></div>
              <div><dt>Sat - Sun</dt><dd>9:00 - 17:00</dd></div>
            </dl>
            <a href="#book">Book at Ballito &gt;</a>
          </article>
        </div>
      </section>

      <AureliaDivider tone="wine" />

      <section className="booking" id="book" data-word="Your hour">
        <p className="eyebrow section-overlay-label">Book now</p>
        <div className="booking-image" data-reveal />
        <div>
          <h2>Your experience is waiting.</h2>
          <p>Choose your studio and let us keep the details.</p>
          <a href="https://www.fresha.com/" target="_blank" rel="noreferrer">Reserve on Fresha &gt;</a>
          <span>Instant confirmation</span>
        </div>
      </section>

      <AureliaDivider tone="footer" />

      <footer className="footer" id="contact">
        <div className="footer-orbit" aria-hidden="true"><span>A</span></div>
        <div className="footer-brand">
          <a href="#top">Aurelia</a>
          <p>Beauty, held with intention.</p>
          <span>Independent beauty house founded in Cape Town by {business.founder}.</span>
        </div>
        <div>
          <p>Navigate</p>
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#gallery">Gallery</a>
          <a href="#locations">Locations</a>
          <a href="#contact">Contact</a>
        </div>
        <div>
          <p>Visit</p>
          <span>Kloof Street / 18 Palm Lane</span>
          <a href={`tel:${business.phone.replace(/\D/g, '')}`}>{business.phone}</a>
          <span>Ballito / 7 Coral House</span>
          <a href="tel:+27329461278">+27 32 946 1278</a>
          <a href={`mailto:${business.email}`}>{business.email}</a>
        </div>
        <div>
          <p>Connect</p>
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer">TikTok</a>
          <a href="#book">Book now &gt;</a>
        </div>
        <small className="footer-bottom">
          <span>(c) 2026 {business.name}</span>
          <span>Quiet luxury / exacting care / South African owned</span>
          <a href="https://nxwbstudios.co.za" target="_blank" rel="noreferrer">
            Developed by <strong>NexWeb AI Studios</strong>
          </a>
        </small>
      </footer>

      <div className="floating-actions" aria-label="Quick actions">
        <a className="back-to-top" href="#top" aria-label="Back to top" data-cursor="Top">&uarr;</a>
        <a
          className="fresha-button"
          href="https://www.fresha.com/"
          target="_blank"
          rel="noreferrer"
          aria-label="Book Aurelia on Fresha"
          data-cursor="Book"
        >
          <span>F</span>
          <em>Fresha</em>
        </a>
        <a
          className="whatsapp-button"
          href={`https://wa.me/${business.whatsapp}?text=${encodeURIComponent('Hello Aurelia, I would like to book an appointment.')}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with Aurelia on WhatsApp"
          data-cursor="Chat"
        >
          <svg viewBox="0 0 32 32" role="presentation" aria-hidden="true">
            <path d="M16.02 4.1A11.76 11.76 0 0 0 5.85 21.78L4.1 28l6.37-1.67A11.75 11.75 0 1 0 16.02 4.1Zm0 21.42c-1.8 0-3.55-.5-5.08-1.45l-.36-.22-3.78.99 1.01-3.68-.24-.38a9.67 9.67 0 1 1 8.45 4.74Zm5.3-7.23c-.29-.15-1.72-.85-1.99-.94-.27-.1-.47-.15-.67.15-.2.29-.76.94-.94 1.14-.17.2-.34.22-.63.07-.29-.15-1.22-.45-2.33-1.44-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.34.44-.51.15-.17.19-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.51.07-.78.37-.27.29-1.03 1.01-1.03 2.45 0 1.44 1.06 2.84 1.2 3.03.15.2 2.08 3.17 5.04 4.45.7.3 1.25.49 1.68.63.71.22 1.35.19 1.86.12.57-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.56-.34Z" />
          </svg>
        </a>
      </div>
    </main>
  );
}

export default App;
