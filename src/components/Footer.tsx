import { business, credit, navLinks, studios } from '../data/site';
import { telLink } from '../lib/whatsapp';

export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-brand">
        <a href="#top" className="footer-logo">Aurelia</a>
        <p>{business.tagline}</p>
        <span>Independent beauty house founded in Cape Town by {business.founder}.</span>
      </div>

      <div className="footer-col">
        <h2>Explore</h2>
        {navLinks.map((link) => (
          <a key={link.href} href={link.href}>{link.label}</a>
        ))}
      </div>

      <div className="footer-col">
        <h2>Visit</h2>
        {studios.map((studio) => (
          <div key={studio.id} className="footer-studio">
            <span>{studio.name}</span>
            <a href={telLink(studio.phone)}>{studio.phone}</a>
          </div>
        ))}
        <a href={`mailto:${business.email}`}>{business.email}</a>
      </div>

      <div className="footer-col">
        <h2>Follow</h2>
        <a href={business.instagram} target="_blank" rel="noreferrer">Instagram</a>
        <a href={business.tiktok} target="_blank" rel="noreferrer">TikTok</a>
        <a href={business.facebook} target="_blank" rel="noreferrer">Facebook</a>
        <a href="#book" className="footer-book">Book now →</a>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} {business.name}</span>
        <span>Quiet luxury · Exacting care · South African owned</span>
        <a href={credit.url} target="_blank" rel="noreferrer">
          Website by <strong>{credit.label}</strong>
        </a>
      </div>
      <span className="footer-word" aria-hidden="true">Aurelia</span>
    </footer>
  );
}
