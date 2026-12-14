import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { serviceCategories } from '../data/site';
import { api, ApiError } from '../booking';
import { useSalonData } from '../booking/useSalonData';
import { combineServices, eligibleStaff, openingWindow } from '../booking/slots';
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

export function BookingFlow({ studioId, categoryId, onStudio, onCategory }: Props) {
  const data = useSalonData();
  const [step, setStep] = useState(0);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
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
  // All chosen treatments, done back to back in one appointment.
  const service = useMemo(() => combineServices(data, serviceIds), [data, serviceIds]);
  const serviceKey = serviceIds.join(',');
  const staffOptions = service
    ? data.staff.filter((s) => s.active && s.studioId === studio.id && service.categories.every((c) => s.categories.includes(c)))
    : [];
  const staffMember = data.staff.find((s) => s.id === (confirmed?.staffId ?? staffId));
  const countIn = (catId: string) => serviceIds.filter((id) => data.services.find((s) => s.id === id)?.categoryId === catId).length;
  const toggleService = (id: string) =>
    setServiceIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  // Drop treatments that were removed or hidden in the dashboard.
  useEffect(() => {
    setServiceIds((ids) => ids.filter((id) => data.services.some((s) => s.id === id && s.active && s.bookable)));
  }, [data.services]);
  useEffect(() => {
    if (staffId !== 'any' && !staffOptions.some((s) => s.id === staffId)) setStaffId('any');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioId, serviceKey]);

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
      const open = Boolean(window) && !tooLate && (!service || eligibleStaff(data, studio, service.categories, d).some((s) => staffId === 'any' || s.id === staffId));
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
      .getSlots({ studioId: studio.id, serviceIds: service.ids, date, staffId })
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
  }, [step, serviceKey, date, staffId, studio.id]);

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
        serviceIds: service.ids,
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
        api.getSlots({ studioId: studio.id, serviceIds: service.ids, date, staffId }).then(setSlots).catch(() => undefined);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setConfirmed(null);
    setStep(0);
    setStart(null);
    setServiceIds([]);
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
        <strong>{service.services.map((x) => x.name).join(' + ')}</strong>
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
    <div className="bk-wrap">
        <div className="bk" ref={flowRef}>
          {confirmed && service ? (
            <div className="bk-done" role="status">
              <span className="bk-check" aria-hidden="true" />
              <p className="eyebrow">You’re booked</p>
              <h3>See you soon, {confirmed.client.name.split(' ')[0]}.</h3>
              <dl>
                <div><dt>Reference</dt><dd className="bk-ref">{confirmed.ref}</dd></div>
                <div><dt>{service.services.length > 1 ? 'Treatments' : 'Treatment'}</dt><dd>{service.services.map((x) => x.name).join(' + ')}</dd></div>
                <div><dt>When</dt><dd>{fmtDate(confirmed.date)} · {fmtTime(confirmed.start)}–{fmtTime(confirmed.end)}</dd></div>
                <div><dt>Where</dt><dd>{studio.name}, {studio.address}</dd></div>
                {staffMember && <div><dt>With</dt><dd>{staffMember.name}</dd></div>}
                <div><dt>Price</dt><dd>{fmtPrice(confirmed.price, service.priceFrom)} · pay at the studio</dd></div>
              </dl>
              <p className="bk-policy">{data.settings.policy}</p>
              <div className="bk-actions">
                <a className="button button--gold" href={icsFile(confirmed, `${service.services.map((x) => x.name).join(' + ')} at Aurelia`, studio.address)} download={`aurelia-${confirmed.ref}.ics`}>
                  Add to calendar
                </a>
                <a
                  className="button button--ghost"
                  href={whatsappLink(`Hi Aurelia! I just booked ${service.services.map((x) => x.name).join(' + ')} on ${fmtDate(confirmed.date)} at ${fmtTime(confirmed.start)} (ref ${confirmed.ref}).`)}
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
                    <legend>Treatments <span>· choose one or more</span></legend>
                    <div className="choice-chips">
                      {serviceCategories.map((c) => {
                        const count = countIn(c.id);
                        return (
                          <label key={c.id} className={`chip${c.id === categoryId ? ' is-selected' : ''}`}>
                            <input type="radio" name="category" value={c.id} checked={c.id === categoryId} onChange={() => onCategory(c.id)} />
                            {c.label}
                            {count > 0 && <em className="chip-count">{count}</em>}
                          </label>
                        );
                      })}
                    </div>
                    <div className="bk-services" aria-label="Choose treatments">
                      {services.map((s) => {
                        const on = serviceIds.includes(s.id);
                        return (
                          <label key={s.id} className={`bk-service${on ? ' is-selected' : ''}`}>
                            <input type="checkbox" value={s.id} checked={on} onChange={() => toggleService(s.id)} />
                            <i className="bk-tick" aria-hidden="true" />
                            <span>
                              <strong>{s.name}</strong>
                              <small>{fmtDuration(s.durationMin)}</small>
                            </span>
                            <b>{fmtPrice(s.price, s.priceFrom)}</b>
                          </label>
                        );
                      })}
                    </div>
                    <div className={`bk-basket${service ? ' is-filled' : ''}`} aria-live="polite">
                      {service ? (
                        <>
                          <span>
                            <strong>
                              {service.services.length} {service.services.length === 1 ? 'treatment' : 'treatments'} · {fmtDuration(service.durationMin)}
                            </strong>
                            <small>{service.services.map((x) => x.name).join(' + ')}</small>
                          </span>
                          <b>{fmtPrice(service.price, service.priceFrom)}</b>
                        </>
                      ) : (
                        <small>No treatments selected yet. You can combine treatments, e.g. a gel overlay and gel toes.</small>
                      )}
                    </div>
                  </fieldset>

                  {service && (
                    <fieldset>
                      <legend>With</legend>
                      {staffOptions.length === 0 && (
                        <p className="bk-note">Nobody at {studio.name} does all of these treatments together. Please book them separately, or remove one.</p>
                      )}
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
                    <button type="button" className="button button--gold button--lg" disabled={!service || staffOptions.length === 0} onClick={() => go(1)}>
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
                    {slots === null ? (
                      <div className="bk-loading" aria-live="polite">Finding open times…</div>
                    ) : groups.length === 0 && !slotsLoading ? (
                      <div className="bk-empty">
                        <p>No open times on this day. Please try another date{staffId !== 'any' ? ' or choose “First available”' : ''}.</p>
                      </div>
                    ) : (
                      <div className={`bk-times${slotsLoading ? ' is-loading' : ''}`} aria-busy={slotsLoading}>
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
  );
}
