import { useRef, useState, type KeyboardEvent } from 'react';
import { serviceCategories } from '../data/site';
import { useSalonData } from '../booking/useSalonData';
import { fmtDuration, fmtPrice } from '../booking/time';
import { ArrowIcon } from './Icons';

export function Services({ onBook }: { onBook: (categoryId: string) => void }) {
  const [active, setActive] = useState(0);
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const category = serviceCategories[active];
  const { services } = useSalonData();
  const treatments = services.filter((s) => s.active && s.categoryId === category.id);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = (active + (event.key === 'ArrowRight' ? 1 : -1) + serviceCategories.length) % serviceCategories.length;
    setActive(next);
    tabsRef.current[next]?.focus();
  };

  return (
    <section className="services section" id="services" aria-labelledby="services-title">
      <span className="watermark" aria-hidden="true">Artistry</span>
      <div className="section-head" data-reveal>
        <p className="eyebrow">Services &amp; prices</p>
        <h2 id="services-title">Soft glamour, exacting hands.</h2>
      </div>

      <div className="service-tabs" role="tablist" aria-label="Treatment categories" onKeyDown={onKeyDown} data-reveal>
        {serviceCategories.map((item, index) => (
          <button
            key={item.id}
            ref={(el) => {
              tabsRef.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={active === index}
            aria-controls={`panel-${item.id}`}
            tabIndex={active === index ? 0 : -1}
            className={active === index ? 'is-active' : ''}
            onClick={() => setActive(index)}
          >
            <span>0{index + 1}</span>
            {item.label}
          </button>
        ))}
      </div>

      <div className="service-panel-wrap" data-reveal>
      <div
        className="service-panel"
        role="tabpanel"
        id={`panel-${category.id}`}
        aria-labelledby={`tab-${category.id}`}
        key={category.id}
      >
        <div className="service-feature">
          <img src={category.image} alt="" loading="lazy" decoding="async" />
          <div>
            <p className="eyebrow">{category.label}</p>
            <h3>{category.title}</h3>
            <p>{category.intro}</p>
            <ul className="chips">
              {category.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="price-list">
          <ul>
            {treatments.map((treatment) => (
              <li key={treatment.id}>
                <div>
                  <strong>
                    {treatment.name}
                    {treatment.note && <em>{treatment.note}</em>}
                  </strong>
                  <small>{treatment.bookable ? fmtDuration(treatment.durationMin) : `+${treatment.durationMin} min`}</small>
                </div>
                <span className="price-dots" aria-hidden="true" />
                <span className="price">{fmtPrice(treatment.price, treatment.priceFrom)}</span>
              </li>
            ))}
          </ul>
          <div className="price-list-foot">
            <p>Prices are per treatment and include consultation &amp; aftercare.</p>
            <button type="button" className="button button--gold" onClick={() => onBook(category.id)} data-cursor="Book">
              Book {category.label.toLowerCase()} <ArrowIcon />
            </button>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
