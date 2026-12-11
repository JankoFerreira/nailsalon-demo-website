import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { galleryImages } from '../data/site';
import { ArrowIcon, CloseIcon } from './Icons';

export function Gallery() {
  const [active, setActive] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const open = (index: number) => {
    lastFocus.current = document.activeElement as HTMLElement;
    setActive(index);
  };
  const close = useCallback(() => {
    setActive(null);
    lastFocus.current?.focus();
  }, []);
  const step = useCallback(
    (dir: number) => setActive((i) => (i === null ? i : (i + dir + galleryImages.length) % galleryImages.length)),
    [],
  );

  useEffect(() => {
    if (active === null) return;
    document.documentElement.classList.add('lightbox-open');
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('lightbox-open');
    };
  }, [active, close, step]);

  const cards = [...galleryImages, ...galleryImages];

  return (
    <section className="gallery section" id="gallery" aria-labelledby="gallery-title">
      <span className="watermark" aria-hidden="true">Inside</span>
      <div className="section-head section-head--split" data-reveal>
        <div>
          <p className="eyebrow">Inside Aurelia</p>
          <h2 id="gallery-title">Quiet rooms, precise hands.</h2>
        </div>
        <a className="text-link" href="#services">
          View the menu <ArrowIcon />
        </a>
      </div>

      <div className="reel" data-reveal>
        <ul className="reel-track">
          {cards.map((image, index) => {
            const realIndex = index % galleryImages.length;
            const duplicate = index >= galleryImages.length;
            return (
              <li className="reel-card" key={`${image.title}-${index}`} aria-hidden={duplicate || undefined}>
                <button
                  type="button"
                  onClick={() => open(realIndex)}
                  tabIndex={duplicate ? -1 : 0}
                  data-cursor="View"
                  aria-label={`View photo: ${image.title}`}
                >
                  <img src={image.src} alt="" loading="lazy" decoding="async" />
                  <span className="reel-index">{String(realIndex + 1).padStart(2, '0')}</span>
                  <span className="reel-caption">
                    <strong>{image.title}</strong>
                    <small>{image.detail}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {active !== null && createPortal(
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={galleryImages[active].title} onClick={close}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={galleryImages[active].full} alt={galleryImages[active].title} />
            <figcaption>
              <strong>{galleryImages[active].title}</strong>
              <span>
                {active + 1} / {galleryImages.length}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="lightbox-close" ref={closeRef} onClick={close} aria-label="Close photo">
            <CloseIcon />
          </button>
          <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo">
            <ArrowIcon />
          </button>
          <button type="button" className="lightbox-nav lightbox-nav--next" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo">
            <ArrowIcon />
          </button>
        </div>,
        document.body,
      )}
    </section>
  );
}
