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

/** Replace each `freshaUrl` with the studio's real Fresha booking link. */
export const studios = [
  {
    id: 'kloof',
    region: 'Cape Town',
    name: 'Kloof Street',
    address: '18 Palm Lane, Kloof Street, Gardens, Cape Town 8001',
    phone: '+27 21 300 0418',
    hours: [
      { days: 'Mon – Fri', time: '09:00 – 18:00' },
      { days: 'Sat – Sun', time: '09:00 – 16:00' },
    ],
    parking: 'Secure street parking and a paid lot on Kloof Street.',
    freshaUrl: 'https://www.fresha.com/',
  },
  {
    id: 'ballito',
    region: 'KwaZulu-Natal',
    name: 'Ballito',
    address: '7 Coral House, Compensation Beach Road, Ballito 4420',
    phone: '+27 32 946 1278',
    hours: [
      { days: 'Mon – Fri', time: '09:30 – 18:30' },
      { days: 'Sat – Sun', time: '09:00 – 17:00' },
    ],
    parking: 'Free on-site parking in front of Coral House.',
    freshaUrl: 'https://www.fresha.com/',
  },
] as const;

export type Studio = (typeof studios)[number];

export type Treatment = { name: string; duration: string; price: string; note?: string };

export type ServiceCategory = {
  id: string;
  label: string;
  title: string;
  intro: string;
  image: string;
  includes: string[];
  treatments: Treatment[];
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
    treatments: [
      { name: 'Gel overlay', duration: '60 min', price: 'R450' },
      { name: 'Builder gel (BIAB)', duration: '75 min', price: 'R560', note: 'Most booked' },
      { name: 'Acrylic full set', duration: '90 min', price: 'R620' },
      { name: 'Gel toes', duration: '45 min', price: 'R380' },
      { name: 'Signature pedicure', duration: '60 min', price: 'R520' },
      { name: 'Nail art', duration: '+15 min', price: 'from R60' },
    ],
  },
  {
    id: 'lashes',
    label: 'Lashes',
    title: 'Lashes, mapped by hand',
    intro:
      'Weightless classics, soft hybrids or airy volume, designed around your eye shape and how you actually live.',
    image: asset('lashes.webp'),
    includes: ['Curl mapping', 'Lash bath', 'Aftercare kit'],
    treatments: [
      { name: 'Classic full set', duration: '90 min', price: 'R780' },
      { name: 'Hybrid full set', duration: '105 min', price: 'R880', note: 'Most booked' },
      { name: 'Volume full set', duration: '120 min', price: 'R980' },
      { name: 'Lash lift & tint', duration: '60 min', price: 'R520' },
      { name: 'Infill (2–3 weeks)', duration: '60 min', price: 'from R420' },
    ],
  },
  {
    id: 'brows',
    label: 'Brows',
    title: 'Brow architecture',
    intro:
      'Measured shaping, soft tint and a clean finish that respects the brows you were born with.',
    image: asset('brows.webp'),
    includes: ['Brow mapping', 'Wax or tweeze', 'Tint blend'],
    treatments: [
      { name: 'Brow shape & tint', duration: '45 min', price: 'R340' },
      { name: 'Brow lamination', duration: '60 min', price: 'R560', note: 'Most booked' },
      { name: 'Henna brows', duration: '60 min', price: 'R480' },
      { name: 'Lamination + lash lift', duration: '100 min', price: 'R980' },
    ],
  },
  {
    id: 'extras',
    label: 'Add-ons',
    title: 'Finishing touches',
    intro:
      'Small refinements before an event, or a little extra care added to any appointment.',
    image: asset('client.webp'),
    includes: ['Express consult', 'Targeted finish', 'Take-home notes'],
    treatments: [
      { name: 'Lash bath & brush', duration: '15 min', price: 'R90' },
      { name: 'Express brow tidy', duration: '20 min', price: 'R180' },
      { name: 'Paraffin hand ritual', duration: '20 min', price: 'R250' },
      { name: 'Event glow package', duration: '30 min', price: 'R290' },
    ],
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
    a: 'A 50% deposit secures appointments longer than 60 minutes. It is taken when you book on Fresha and comes off your final bill.',
  },
  {
    q: 'What is your cancellation policy?',
    a: 'Please give us at least 24 hours notice to move or cancel. Late cancellations and no-shows forfeit the deposit.',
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
];

export const credit = {
  label: 'Ferion',
  url: 'https://ferion.co.za',
};
