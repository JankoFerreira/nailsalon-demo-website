type Tone = 'paper' | 'pearl' | 'lilac' | 'aubergine' | 'chrome' | 'wine' | 'night' | 'none';

/** Soft wave between two sections. `from` is the colour above, `to` the colour below. */
export function Divider({ from, to }: { from: Tone; to: Tone }) {
  return (
    <div className={`divider divider--from-${from} divider--to-${to}`} aria-hidden="true">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" focusable="false">
        <path className="divider-fill" d="M0 80V40C160 6 320 6 480 40s320 34 480 0 320-34 480 0v40Z" />
        <path className="divider-line" d="M0 40C160 6 320 6 480 40s320 34 480 0 320-34 480 0" />
      </svg>
      <span className="divider-mark">
        <b />
      </span>
    </div>
  );
}
