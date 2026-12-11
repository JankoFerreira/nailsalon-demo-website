import { useEffect, useState } from 'react';
import { api } from '../booking';
import { dayNamesLong } from '../booking/time';
import type { Settings, Studio } from '../booking/types';
import { useAdmin } from './context';
import { Field } from './ui';

export function SettingsPage() {
  const { data, studioId, run, reload } = useAdmin();
  const [studio, setStudio] = useState<Studio>(() => structuredClone(data.studios.find((s) => s.id === studioId)!));
  const [settings, setSettings] = useState<Settings>(() => ({ ...data.settings }));

  useEffect(() => {
    setStudio(structuredClone(data.studios.find((s) => s.id === studioId)!));
  }, [studioId, data.studios]);

  const setDay = (d: number, patch: Partial<{ open: string; close: string }> | null) => {
    const hours = [...studio.hours];
    hours[d] = patch === null ? null : { ...(hours[d] ?? { open: '09:00', close: '17:00' }), ...patch };
    setStudio({ ...studio, hours });
  };

  const saveStudio = async () => {
    const bad = studio.hours.some((h) => h && h.close <= h.open);
    if (bad) return run(async () => { throw new Error('Closing time must be after opening time.'); });
    if (await run(() => api.saveStudio(studio), `${studio.name} saved — the website is updated`)) await reload();
  };
  const saveSettings = async () => {
    if (await run(() => api.saveSettings(settings), 'Booking rules saved')) await reload();
  };

  return (
    <div className="adm-settings">
      <section className="adm-card">
        <header><h2>{studio.name} studio</h2></header>
        <div className="adm-form">
          <Field label="Phone"><input value={studio.phone} onChange={(e) => setStudio({ ...studio, phone: e.target.value })} /></Field>
          <Field label="Region"><input value={studio.region} onChange={(e) => setStudio({ ...studio, region: e.target.value })} /></Field>
          <Field label="Address" wide><input value={studio.address} onChange={(e) => setStudio({ ...studio, address: e.target.value })} /></Field>
          <Field label="Parking note" wide><input value={studio.parking} onChange={(e) => setStudio({ ...studio, parking: e.target.value })} /></Field>
        </div>
        <h3 className="adm-sub">Opening hours</h3>
        <div className="adm-hours">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const h = studio.hours[d];
            return (
              <div key={d} className={h ? '' : 'is-closed'}>
                <label className="adm-check">
                  <input type="checkbox" checked={!!h} onChange={(e) => setDay(d, e.target.checked ? {} : null)} />
                  {dayNamesLong[d]}
                </label>
                {h ? (
                  <span>
                    <input type="time" step={900} value={h.open} onChange={(e) => setDay(d, { open: e.target.value })} aria-label={`${dayNamesLong[d]} opens`} />
                    <em>to</em>
                    <input type="time" step={900} value={h.close} onChange={(e) => setDay(d, { close: e.target.value })} aria-label={`${dayNamesLong[d]} closes`} />
                  </span>
                ) : (
                  <span className="adm-muted">Closed</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="adm-card-foot"><button type="button" className="adm-btn adm-btn--primary" onClick={saveStudio}>Save studio</button></div>
      </section>

      <section className="adm-card">
        <header><h2>Online booking rules</h2><span className="adm-muted adm-small">All studios</span></header>
        <div className="adm-form">
          <Field label="Time slots every" hint="How often start times are offered">
            <select value={settings.slotStepMin} onChange={(e) => setSettings({ ...settings, slotStepMin: Number(e.target.value) })}>
              {[10, 15, 20, 30, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </Field>
          <Field label="Minimum notice" hint="Clients can’t book closer to now than this">
            <select value={settings.leadTimeMin} onChange={(e) => setSettings({ ...settings, leadTimeMin: Number(e.target.value) })}>
              {[0, 30, 60, 120, 240, 720, 1440].map((m) => <option key={m} value={m}>{m === 0 ? 'None' : m < 60 ? `${m} minutes` : m < 1440 ? `${m / 60} hours` : '1 day'}</option>)}
            </select>
          </Field>
          <Field label="Book up to" hint="How far ahead clients can book">
            <select value={settings.maxDaysAhead} onChange={(e) => setSettings({ ...settings, maxDaysAhead: Number(e.target.value) })}>
              {[14, 30, 60, 90, 180].map((d) => <option key={d} value={d}>{d} days ahead</option>)}
            </select>
          </Field>
          <Field label="Booking policy (shown to clients)" wide>
            <textarea rows={3} value={settings.policy} onChange={(e) => setSettings({ ...settings, policy: e.target.value })} />
          </Field>
        </div>
        <div className="adm-card-foot"><button type="button" className="adm-btn adm-btn--primary" onClick={saveSettings}>Save rules</button></div>
      </section>
    </div>
  );
}
