import { useEffect, useState } from 'react';
import { business, navLinks } from '../data/site';
import { useSalonData } from '../booking/useSalonData';
import { telLink } from '../lib/whatsapp';
import { useScrolledPast } from '../hooks/useScrollY';

export function Header() {
  const { studios } = useSalonData();
  const scrolled = useScrolledPast(0.6);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const close = () => window.innerWidth > 980 && setOpen(false);
    window.addEventListener('resize', close);
    return () => window.removeEventListener('resize', close);
  }, []);

  const closeMenu = () => setOpen(false);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <a className="monogram" href="#top" aria-label={`${business.name}, back to top`} onClick={closeMenu}>
        A<span>urelia</span>
      </a>

      <nav className="desktop-nav" aria-label="Main">
        {navLinks.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>

      <div className="header-actions">
        <a className="header-book" href="#book" data-cursor="Book" onClick={closeMenu}>
          Book now
        </a>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </div>

      <div className="mobile-menu" id="mobile-menu" hidden={!open}>
        <nav aria-label="Mobile">
          {navLinks.map((link, index) => (
            <a key={link.href} href={link.href} onClick={closeMenu} style={{ transitionDelay: `${80 + index * 50}ms` }}>
              <small>0{index + 1}</small>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="mobile-menu-foot">
          {studios.map((studio) => (
            <a key={studio.id} href={telLink(studio.phone)}>
              <small>{studio.name}</small>
              {studio.phone}
            </a>
          ))}
          <a className="button button--gold" href="#book" onClick={closeMenu}>
            Book an appointment
          </a>
        </div>
      </div>
    </header>
  );
}
