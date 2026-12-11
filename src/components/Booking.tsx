import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { images, serviceCategories } from '../data/site';
import { api, ApiError } from '../booking';
import { useSalonData } from '../booking/useSalonData';
import { eligibleStaff, openingWindow } from '../booking/slots';
import { addDays, dayShort, fmtDate, fmtDuration, fmtPrice, fmtTime, nowSast, todaySast } from '../booking/time';
import type { Booking as BookingT, Slot } from '../booking/types';
import { whatsappLink } from '../lib/whatsapp';
import { ArrowIcon, WhatsAppIcon } from './Icons';

type Props = {
  studioId: string;
  categoryId: string;
  onStudio: (id: string) => void;
  onCategory: (id: string) => void;
};

const STEPS = ['Treatment', 'Date & time', 'Your details'];
const DAYS_SHOWN = 21;

function icsFile(b: BookingT, title: string, location: string) {
  const stamp = (date: string, min: number) => {
    // South African time is UTC+2 with no daylight saving.
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCMinutes(min - 120);
    return d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  };
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aurelia//Booking//EN', 'BEGIN:VEVENT',
    `UID:${b.id}@aurelia`, `DTSTAMP:${stamp(todaySast(), 0)}`,
    `DTSTART:${stamp(b.date, b.start)}`, `DTEND:${stamp(b.date, b.end)}`,
    `SUMMARY:${title}`, `LOCATION:${location.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Booking reference ${b.ref}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

export function Booking({ studioId, categoryId, onStudio, onCategory }: Props) {
  const data = useSalonData();
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState<string>('any');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const autoPicked = useRef(false);
  const [start, setStart] = useState<number | null>(null);
  const [client, setClient] = useState({ name: '', phone: '', email: '', notes: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<BookingT | null>(null);
  const flowRef = useRef<HTMLDivElement>(null);

  const studio = data.studios.find((s) => s.id === studioId) ?? data.studios[0];
  const services = data.services.filter((s) => s.active && s.bookable && s.categoryId === categoryId);
  const service = data.services.find((s) => s.id === serviceId);
  const staffOptions = service ? data.staff.filter((s) => s.active && s.studioId === studio.id && s.categories.includes(service.categoryId)) : [];
  const staffMember = data.staff.find((s) => s.id === (confirmed?.staffId ?? staffId));

  // Reset choices that no longer fit when the studio or category changes.
  useEffect(() => {
    if (!services.some((s) => s.id === serviceId)) setServiceId('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, data.services]);
  useEffect(() => {
    if (staffId !== 'any' && !staffOptions.some((s) => s.id === staffId)) setStaffId('any');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioId, serviceId]);

  // When the visitor arrives from a "Book" button elsewhere, go back to step 1.
  useEffect(() => {
    if (!confirmed) setStep(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioId, categoryId]);

  const days = useMemo(() => {
    const { date: today, minutes: nowMin } = nowSast();
    const max = Math.min(DAYS_SHOWN, data.settings.maxDaysAhead + 1);
    return Array.from({ length: max }, (_, i) => {
      const d = addDays(today, i);
      const window = openingWindow(studio, d);
      const tooLate = d === today && window && service ? nowMin + data.settings.leadTimeMin > window.end - service.durationMin : false;
      const open = Boolean(window) && !tooLate && (!service || eligibleStaff(data, studio, service, d).some((s) => staffId === 'any' || s.id === staffId));
      return { date: d, open };
    });
  }, [data, studio, service, staffId]);

  // Pick the first open day automatically.
  useEffect(() => {
    if (step !== 1) return;
    if (!date || !days.find((d) => d.date === date)?.open) {
      const first = days.find((d) => d.open);
      autoPicked.current = true;
      setDate(first?.date ?? '');
    }
  }, [step, days, date]);

  useEffect(() => {
    if (step !== 1 || !service || !date) return;
    let cancelled = false;
    setSlotsLoading(true);
    setStart(null);
    api
      .getSlots({ studioId: studio.id, serviceId: service.id, date, staffId })
      .then((s) => {
        if (cancelled) return;
        if (!s.length && autoPicked.current) {
          // The first open day is fully booked: jump to the next open day.
          const next = days.find((d) => d.open && d.date > date);
          if (next) {
            setDate(next.date);
            return;
          }
        }
        autoPicked.current = false;
        setSlots(s);
      })
      .catch(() => !cancelled && setSlots([]))
      .finally(() => !cancelled && setSlotsLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, service, date, staffId, studio.id]);

  const scrollToFlow = () => {
    const top = flowRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 60) flowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const go = (n: number) => {
    setError('');
    setStep(n);
    requestAnimationFrame(scrollToFlow);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!service || start === null) return;
    setSubmitting(true);
    setError('');
    try {
      const booking = await api.createBooking({
        studioId: studio.id,
        serviceId: service.id,
        staffId,
        date,
        start,
        client: { name: client.name, phone: client.phone, email: client.email || undefined },
        notes: client.notes || undefined,
      });
      setConfirmed(booking);
      requestAnimationFrame(scrollToFlow);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
      setError(message);
      if (err instanceof ApiError && err.status === 409) {
        setStep(1);
        setSlots(null);
        api.getSlots({ studioId: studio.id, serviceId: service.id, date, staffId }).then(setSlots).catch(() => undefined);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setConfirmed(null);
    setStep(0);
    setStart(null);
    setServiceId('');
    setClient((c) => ({ ...c, notes: '' }));
  };

  const groups = useMemo(() => {
    const list = slots ?? [];
    return [
      { label: 'Morning', items: list.filter((s) => s.start < 12 * 60) },
      { label: 'Afternoon', items: list.filter((s) => s.start >= 12 * 60 && s.start < 17 * 60) },
      { label: 'Evening', items: list.filter((s) => s.start >= 17 * 60) },
    ].filter((g) => g.items.length);
  }, [slots]);

  const summary = service && (
    <div className="bk-summary">
      <div>
        <strong>{service.name}</strong>
        <span>
          {studio.name} · {fmtDuration(service.durationMin)}
          {staffMember && staffId !== 'any' ? ` · with ${staffMember.name.split(' ')[0]}` : ''}
        </span>
        {date && start !== null && <span>{fmtDate(date)} at {fmtTime(start)}</span>}
      </div>
      <b>{fmtPrice(service.price, service.priceFrom)}</b>
    </div>
  );

  return (
    <section className="booking" id="book" aria-labelledby="booking-title">
      <div className="booking-media" aria-hidden="true">
        <img src={images.booking} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="booking-panel section">
        <span className="watermark" aria-hidden="true">Your hour</span>
        <p className="eyebrow" data-reveal>Book online</p>
        <h2 id="booking-title" data-reveal>Your hour is waiting.</h2>
        <p className="booking-intro" data-reveal>
          Choose your treatment, pick a time that suits you and you’re booked. Instant confirmation, no account needed.
        </p>

        <div className="bk" ref={flowRef} data-reveal>
          {confirmed && service ? (
            <div className="bk-done" role="status">
              <span className="bk-check" aria-hidden="true" />
              <p className="eyebrow">You’re booked</p>
              <h3>See you soon, {confirmed.client.name.split(' ')[0]}.</h3>
              <dl>
                <div><dt>Reference</dt><dd className="bk-ref">{confirmed.ref}</dd></div>
                <div><dt>Treatment</dt><dd>{service.name}</dd></div>
                <div><dt>When</dt><dd>{fmtDate(confirmed.date)} · {fmtTime(confirmed.start)}–{fmtTime(confirmed.end)}</dd></div>
                <div><dt>Where</dt><dd>{studio.name}, {studio.address}</dd></div>
                {staffMember && <div><dt>With</dt><dd>{staffMember.name}</dd></div>}
                <div><dt>Price</dt><dd>{fmtPrice(confirmed.price, service.priceFrom)} · pay at the studio</dd></div>
              </dl>
              <p className="bk-policy">{data.settings.policy}</p>
              <div className="bk-actions">
                <a className="button button--gold" href={icsFile(confirmed, `${service.name} at Aurelia`, studio.address)} download={`aurelia-${confirmed.ref}.ics`}>
                  Add to calendar
                </a>
                <a
                  className="button button--ghost"
                  href={whatsappLink(`Hi Aurelia! I just booked ${service.name} on ${fmtDate(confirmed.date)} at ${fmtTime(confirmed.start)} (ref ${confirmed.ref}).`)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon /> Message us
                </a>
              </div>
              <button type="button" className="bk-link" onClick={reset}>Book another treatment</button>
            </div>
          ) : (
            <>
              <ol className="bk-steps" aria-label="Booking steps">
                {STEPS.map((label, i) => (
                  <li key={label} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
                    <button type="button" disabled={i > step} onClick={() => go(i)}>
                      <span>{i + 1}</span>
                      {label}
                    </button>
                  </li>
                ))}
              </ol>

              {step === 0 && (
                <div className="bk-step">
                  <fieldset>
                    <legend>Studio</legend>
                    <div className="choice-grid">
                      {data.studios.map((s) => (
                        <label key={s.id} className={`choice${s.id === studio.id ? ' is-selected' : ''}`}>
                          <input type="radio" name="studio" value={s.id} checked={s.id === studio.id} onChange={() => onStudio(s.id)} />
                          <strong>{s.name}</strong>
                          <small>{s.region}</small>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Treatment</legend>
                    <div className="choice-chips">
                      {serviceCategories.map((c) => (
                        <label key={c.id} className={`chip${c.id === categoryId ? ' is-selected' : ''}`}>
                          <input type="radio" name="category" value={c.id} checked={c.id === categoryId} onChange={() => onCategory(c.id)} />
                          {c.label}
                        </label>
                      ))}
                    </div>
                    <div className="bk-services" role="radiogroup" aria-label="Choose a treatment">
                      {services.map((s) => (
                        <label key={s.id} className={`bk-service${s.id === serviceId ? ' is-selected' : ''}`}>
                          <input type="radio" name="service" value={s.id} checked={s.id === serviceId} onChange={() => setServiceId(s.id)} />
                          <span>
                            <strong>{s.name}</strong>
                            <small>{fmtDuration(s.durationMin)}</small>
                          </span>
                          <b>{fmtPrice(s.price, s.priceFrom)}</b>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {service && staffOptions.length > 0 && (
                    <fieldset>
                      <legend>With</legend>
                      <div className="choice-chips">
                        <label className={`chip${staffId === 'any' ? ' is-selected' : ''}`}>
                          <input type="radio" name="staff" checked={staffId === 'any'} onChange={() => setStaffId('any')} />
                          First available
                        </label>
                        {staffOptions.map((s) => (
                          <label key={s.id} className={`chip${staffId === s.id ? ' is-selected' : ''}`}>
                            <input type="radio" name="staff" checked={staffId === s.id} onChange={() => setStaffId(s.id)} />
                            {s.name.split(' ')[0]}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  <div className="bk-nav">
                    <button type="button" className="button button--gold button--lg" disabled={!service} onClick={() => go(1)}>
                      Choose a time <ArrowIcon />
                    </button>
                  </div>
                </div>
              )}

              {step === 1 && service && (
                <div className="bk-step">
                  {summary}
                  <fieldset>
                    <legend>Date</legend>
                    <div className="bk-days" role="radiogroup" aria-label="Choose a date">
                      {days.map((d) => (
                        <label key={d.date} className={`bk-day${d.date === date ? ' is-selected' : ''}${d.open ? '' : ' is-closed'}`}>
                          <input type="radio" name="date" value={d.date} disabled={!d.open} checked={d.date === date} onChange={() => {
                            autoPicked.current = false;
                            setDate(d.date);
                          }} />
                          <small>{d.date === todaySast() ? 'Today' : dayShort(d.date)}</small>
                          <strong>{Number(d.date.slice(8))}</strong>
                          <small>{fmtDate(d.date, false).split(' ')[1]}</small>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend>Time {date && <span>· {fmtDate(date)}</span>}</legend>
                    {slotsLoading || slots === null ? (
                      <div className="bk-loading" aria-live="polite">Finding open times…</div>
                    ) : groups.length === 0 ? (
                      <div className="bk-empty">
                        <p>No open times on this day. Please try another date{staffId !== 'any' ? ' or choose “First available”' : ''}.</p>
                      </div>
                    ) : (
                      <div className="bk-times">
                        {groups.map((g) => (
                          <div key={g.label}>
                            <p>{g.label}</p>
                            <div role="radiogroup" aria-label={`${g.label} times`}>
                              {g.items.map((s) => (
                                <label key={s.start} className={`bk-time${s.start === start ? ' is-selected' : ''}`}>
                                  <input type="radio" name="time" value={s.start} checked={s.start === start} onChange={() => setStart(s.start)} />
                                  {fmtTime(s.start)}
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </fieldset>
                  {error && <p className="bk-error" role="alert">{error}</p>}

                  <div className="bk-nav">
                    <button type="button" className="bk-link" onClick={() => go(0)}>← Back</button>
                    <button type="button" className="button button--gold button--lg" disabled={start === null} onClick={() => go(2)}>
                      Continue <ArrowIcon />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && service && start !== null && (
                <form className="bk-step" onSubmit={submit}>
                  {summary}
                  <div className="bk-fields">
                    <label>
                      <span>Full name</span>
                      <input required autoComplete="name" value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} />
                    </label>
                    <label>
                      <span>Mobile number</span>
                      <input required type="tel" autoComplete="tel" inputMode="tel" placeholder="082 123 4567" value={client.phone} onChange={(e) => setClient({ ...client, phone: e.target.value })} />
                    </label>
                    <label className="bk-wide">
                      <span>Email <em>(optional, for your confirmation)</em></span>
                      <input type="email" autoComplete="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} />
                    </label>
                    <label className="bk-wide">
                      <span>Anything we should know? <em>(optional)</em></span>
                      <textarea rows={3} maxLength={500} placeholder="Allergies, inspiration, first visit…" value={client.notes} onChange={(e) => setClient({ ...client, notes: e.target.value })} />
                    </label>
                  </div>
                  <p className="bk-policy">{data.settings.policy}</p>
                  {error && <p className="bk-error" role="alert">{error}</p>}
                  <div className="bk-nav">
                    <button type="button" className="bk-link" onClick={() => go(1)}>← Back</button>
                    <button type="submit" className="button button--gold button--lg" disabled={submitting}>
                      {submitting ? 'Booking…' : 'Confirm booking'} <ArrowIcon />
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
        {api.mode === 'demo' && <p className="bk-demo">Demo mode: bookings are saved in this browser only.</p>}
      </div>
    </section>
  );
}
