import { useEffect, useRef } from 'react';

/**
 * Desktop-only custom cursor: a soft aura plus a monogram ring that grows and
 * shows a label over links and buttons. Not rendered on touch devices.
 */
export function Cursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const aura = auraRef.current;
    const label = labelRef.current;
    if (!ring || !aura || !label) return;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPos = { ...target };
    const auraPos = { ...target };
    let frame = 0;
    let visible = false;

    const tick = () => {
      ringPos.x += (target.x - ringPos.x) * 0.35;
      ringPos.y += (target.y - ringPos.y) * 0.35;
      auraPos.x += (target.x - auraPos.x) * 0.12;
      auraPos.y += (target.y - auraPos.y) * 0.12;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      aura.style.transform = `translate3d(${auraPos.x}px, ${auraPos.y}px, 0)`;
      const settled = Math.abs(target.x - auraPos.x) < 0.3 && Math.abs(target.y - auraPos.y) < 0.3;
      frame = settled ? 0 : window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      target.x = event.clientX;
      target.y = event.clientY;
      if (!visible) {
        visible = true;
        document.documentElement.classList.add('has-cursor');
      }
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const onOver = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>('a, button, summary, [data-cursor]') : null;
      const text = el ? el.dataset.cursor ?? '' : '';
      label.textContent = text;
      document.documentElement.classList.toggle('cursor-hover', Boolean(el));
      document.documentElement.classList.toggle('cursor-label', Boolean(text));
    };

    const onLeave = () => {
      visible = false;
      document.documentElement.classList.remove('has-cursor', 'cursor-hover', 'cursor-label');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.documentElement.classList.remove('has-cursor', 'cursor-hover', 'cursor-label');
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div className="cursor-aura" ref={auraRef} aria-hidden="true" />
      <div className="cursor-ring" ref={ringRef} aria-hidden="true">
        <i>A</i>
        <span ref={labelRef} />
      </div>
    </>
  );
}
