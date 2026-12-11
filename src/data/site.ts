/**
 * All salon content lives here.
 * To re-skin this demo for a new prospect, edit this file (and the colours in
 * src/styles/tokens.css). No component code needs to change.
 */

const asset = (fileName: string) => `${import.meta.env.BASE_URL}assets/${fileName}`;

export const business = {
  name: 'Aurelia Beauty House',
  shortName: 'Aurelia',
  tagline: 'Beauty, held with intention.',
  founder: 'Naledi Mokoena',
  established: 2021,
  email: 'rituals@aureliabeauty.co.za',
  whatsapp: '27213000418', // international format, no "+" or spaces
  whatsappGreeting: 'Hi there! Welcome to Aurelia. How can we help you today?',
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/',
  facebook: 'https://www.facebook.com/',
  rating: '4.9',
  visits: '1k+',
};

export type ServiceCategory = {
  id: string;
  label: string;
  title: string;
  intro: string;
  image: string;
  includes: string[];
};

export const serviceCategories: ServiceCategory[] = [
  {
    id: 'nails',
    label: 'Nails',
    title: 'Polished hands & feet',
    intro:
      'Careful dry prep, balanced structure and tonal colour advice. Every manicure finishes with cuticle oil and a hand massage.',
    image: asset('nails.webp'),
    includes: ['Dry prep', 'Colour consult', 'Cuticle oil'],
  },
  {
    id: 'lashes',
    label: 'Lashes',
    title: 'Lashes, mapped by hand',
    intro:
      'Weightless classics, soft hybrids or airy volume, designed around your eye shape and how you actually live.',
    image: asset('lashes.webp'),
    includes: ['Curl mapping', 'Lash bath', 'Aftercare kit'],
  },
  {
    id: 'brows',
    label: 'Brows',
    title: 'Brow architecture',
    intro:
      'Measured shaping, soft tint and a clean finish that respects the brows you were born with.',
    image: asset('brows.webp'),
    includes: ['Brow mapping', 'Wax or tweeze', 'Tint blend'],
  },
  {
    id: 'extras',
    label: 'Add-ons',
    title: 'Finishing touches',
    intro:
      'Small refinements before an event, or a little extra care added to any appointment.',
    image: asset('client.webp'),
    includes: ['Express consult', 'Targeted finish', 'Take-home notes'],
  },
];

export const galleryImages = [
  { src: asset('hero-sm.webp'), full: asset('hero.webp'), title: 'The Kloof room', detail: 'Cape Town light' },
  { src: asset('lashes.webp'), full: asset('lashes.webp'), title: 'Lash artistry', detail: 'Mapped by hand' },
  { src: asset('brows.webp'), full: asset('brows.webp'), title: 'Brow architecture', detail: 'Measured softly' },
  { src: asset('nails.webp'), full: asset('nails.webp'), title: 'Tonal manicure', detail: 'Burgundy gloss' },
  { src: asset('studio.webp'), full: asset('studio.webp'), title: 'The studio', detail: 'Table Mountain views' },
  { src: asset('tools.webp'), full: asset('tools.webp'), title: 'Prepared with care', detail: 'Every tool, considered' },
  { src: asset('detail.webp'), full: asset('detail.webp'), title: 'The details', detail: 'Sterilised, every visit' },
  { src: asset('client.webp'), full: asset('client.webp'), title: 'The final look', detail: 'Still entirely you' },
];

export const images = {
  hero: asset('hero.webp'),
  heroSmall: asset('hero-sm.webp'),
  story: asset('studio.webp'),
  reviews: asset('nails.webp'),
  booking: asset('detail.webp'),
};

export const reviews = [
  { quote: 'My lash set was feather-light, full, and somehow still looked completely natural.', author: 'Zinhle M.', detail: 'Kloof Street · Hybrid lash set' },
  { quote: 'The quietest, most careful brow appointment I have had in Cape Town.', author: 'Megan V.', detail: 'Kloof Street · Brow lamination' },
  { quote: 'Aurelia is my monthly pause. Warm tea, precise hands, and no rushed feeling.', author: 'Thato R.', detail: 'Kloof Street · Gel overlay' },
  { quote: 'My nails lasted three full weeks and the colour advice was perfect.', author: 'Leah P.', detail: 'Ballito · Builder gel' },
  { quote: 'The Ballito room feels like a little coastal retreat, but the finish is city sharp.', author: 'Priya N.', detail: 'Ballito · Lash lift & tint' },
  { quote: 'They noted my curl, my brow tint, and my almond milk flat white. I was sold.', author: 'Carmen J.', detail: 'Kloof Street · Brow shape & tint' },
];

export const promises = [
  { title: 'Hospital-grade hygiene', text: 'Autoclave-sterilised tools and single-use files for every client.' },
  { title: 'Five-day finish care', text: 'Something not right within five days? We fix it, free of charge.' },
  { title: 'Remembered, not rushed', text: 'Your curl, shape and shade are saved for next time.' },
];

export const faqs = [
  {
    q: 'Do I need to pay a deposit?',
    a: 'Booking online is free. For full lash sets and appointments over 90 minutes we may send a secure deposit link on WhatsApp, which comes off your final bill.',
  },
  {
    q: 'What is your cancellation policy?',
    a: 'Please give us at least 24 hours notice to move or cancel, by WhatsApp or phone, quoting your booking reference. Late cancellations and no-shows may be charged.',
  },
  {
    q: 'How long do lash extensions and gel nails last?',
    a: 'Lash sets last through a natural shed cycle of 2–3 weeks, when an infill is ideal. Gel and builder gel typically last 3–4 weeks.',
  },
  {
    q: 'Do you patch test for lashes and brow tint?',
    a: 'Yes. First-time lash and tint clients get a quick patch test at least 48 hours before the appointment. Just pop in or ask us on WhatsApp.',
  },
  {
    q: 'Can I buy a gift voucher?',
    a: 'Absolutely. Vouchers are available for any amount or treatment, valid for 12 months at both studios. Message us on WhatsApp to order one.',
  },
  {
    q: 'Where do I park?',
    a: 'Kloof Street has secure street parking and a paid lot nearby. Ballito has free on-site parking in front of Coral House.',
  },
];

export const navLinks = [
  { href: '#about', label: 'About' },
  { href: '#services', label: 'Services' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#locations', label: 'Studios' },
  { href: '#faq', label: 'FAQ' },
  { href: '#book', label: 'Book' },
];

export const credit = {
  label: 'Ferion',
  url: 'https://ferion.co.za',
};
