import { useState } from 'react';
import { serviceCategories } from './data/site';
import { seedStudios as studios } from './booking/seed';
import { useReveal } from './hooks/useReveal';
import { useMediaQuery } from './hooks/useMediaQuery';
import { Cursor } from './components/Cursor';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Divider } from './components/Divider';
import { Promise } from './components/Promise';
import { Gallery } from './components/Gallery';
import { Story } from './components/Story';
import { Services } from './components/Services';
import { Reviews } from './components/Reviews';
import { Locations } from './components/Locations';
import { Booking } from './components/Booking';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { FloatingActions } from './components/FloatingActions';

export default function App() {
  useReveal();
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine) and (min-width: 900px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [studioId, setStudioId] = useState<string>(studios[0].id);
  const [categoryId, setCategoryId] = useState<string>(serviceCategories[0].id);

  const goToBooking = () =>
    document.getElementById('book')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      {finePointer && !reducedMotion && <Cursor />}
      <Header />
      <main id="main">
        <Hero />
        <Divider from="none" to="paper" />
        <Promise />
        <Divider from="paper" to="lilac" />
        <Gallery />
        <Divider from="lilac" to="pearl" />
        <Story />
        <Divider from="pearl" to="aubergine" />
        <Services
          onBook={(id) => {
            setCategoryId(id);
            goToBooking();
          }}
        />
        <Divider from="aubergine" to="chrome" />
        <Reviews />
        <Divider from="chrome" to="paper" />
        <Locations
          onBook={(id) => {
            setStudioId(id);
            goToBooking();
          }}
        />
        <Divider from="paper" to="wine" />
        <Booking studioId={studioId} categoryId={categoryId} onStudio={setStudioId} onCategory={setCategoryId} />
        <Divider from="wine" to="pearl" />
        <Faq />
        <Divider from="pearl" to="night" />
      </main>
      <Footer />
      <FloatingActions />
    </>
  );
}
