import { useState } from 'react';
import { api } from '../booking';
import { makeId } from '../booking/slots';
import { fmtDuration, fmtPrice } from '../booking/time';
import type { Service } from '../booking/types';
import { serviceCategories } from '../data/site';
import { useAdmin } from './context';
import { Drawer, Field } from './ui';

const blank = (categoryId: string): Service => ({ id: '', categoryId, name: '', durationMin: 60, price: 0, active: true, bookable: true });

export function ServicesPage() {
  const { data, run, reload } = useAdmin();
  const [edit, setEdit] = useState<Service | null>(null);

  const save = async () => {
    if (!edit) return;
    const svc = { ...edit, id: edit.id || makeId(), name: edit.name.trim(), note: edit.note?.trim() || undefined };
    const r = await run(() => api.saveService(svc), 'Service saved — the website price list is updated');
    if (r) {
      await reload();
      setEdit(null);
    }
  };
  const remove = async () => {
    if (!edit?.id || !window.confirm(`Remove "${edit.name}"? Past bookings keep their details.`)) return;
    await run(() => api.deleteService(edit.id), 'Service removed');
    await reload();
    setEdit(null);
  };

  return (
    <div>
      <div className="adm-actions-row">
        <p className="adm-muted">Prices and durations here drive the website menu and the online booking times.</p>
        <button type="button" className="adm-btn adm-btn--primary" onClick={() => setEdit(blank(serviceCategories[0].id))}>+ Add service</button>
      </div>
      {serviceCategories.map((c) => {
        const items = data.services.filter((s) => s.categoryId === c.id);
        return (
          <section key={c.id} className="adm-card">
            <header>
              <h2>{c.label}</h2>
              <button type="button" className="adm-link" onClick={() => setEdit(blank(c.id))}>+ Add</button>
            </header>
            <ul className="adm-rows">
              {items.map((s) => (
                <li key={s.id} className={s.active ? '' : 'is-off'}>
                  <button type="button" onClick={() => setEdit({ ...s })}>
                    <span className="adm-list-main">
                      <strong>{s.name} {s.note && <em className="adm-tag">{s.note}</em>}</strong>
                      <small>
                        {fmtDuration(s.durationMin)}
                        {!s.bookable && ' · add-on, not booked on its own'}
                        {!s.active && ' · hidden'}
                      </small>
                    </span>
                    <b>{fmtPrice(s.price, s.priceFrom)}</b>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {edit && (
        <Drawer
          title={edit.id ? 'Edit service' : 'New service'}
          onClose={() => setEdit(null)}
          footer={
            <>
              {edit.id && <button type="button" className="adm-btn adm-btn--danger-ghost" onClick={remove}>Remove</button>}
              <button type="button" className="adm-btn" onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className="adm-btn adm-btn--primary" onClick={save} disabled={!edit.name.trim() || edit.durationMin < 5}>Save</button>
            </>
          }
        >
          <div className="adm-form">
            <Field label="Name" wide>
              <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus />
            </Field>
            <Field label="Category">
              <select value={edit.categoryId} onChange={(e) => setEdit({ ...edit, categoryId: e.target.value })}>
                {serviceCategories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Duration (minutes)">
              <input type="number" min={5} step={5} value={edit.durationMin} onChange={(e) => setEdit({ ...edit, durationMin: Number(e.target.value) })} />
            </Field>
            <Field label="Price (R)">
              <input type="number" min={0} step={10} value={edit.price} onChange={(e) => setEdit({ ...edit, price: Number(e.target.value) })} />
            </Field>
            <Field label="Badge (optional)" hint='e.g. "Most booked" or "New"'>
              <input value={edit.note ?? ''} onChange={(e) => setEdit({ ...edit, note: e.target.value })} />
            </Field>
            <div className="adm-field adm-field--wide adm-toggles">
              <label className="adm-check"><input type="checkbox" checked={!!edit.priceFrom} onChange={(e) => setEdit({ ...edit, priceFrom: e.target.checked })} /> Show as “from” price</label>
              <label className="adm-check"><input type="checkbox" checked={edit.bookable} onChange={(e) => setEdit({ ...edit, bookable: e.target.checked })} /> Can be booked online on its own</label>
              <label className="adm-check"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Show on website</label>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}
