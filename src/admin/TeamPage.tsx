import { useState } from 'react';
import { api } from '../booking';
import { makeId } from '../booking/slots';
import { dayNames } from '../booking/time';
import type { Staff } from '../booking/types';
import { serviceCategories } from '../data/site';
import { useAdmin } from './context';
import { Drawer, Field } from './ui';

const colors = ['#6e213f', '#b0789c', '#c29a5b', '#5d7d8f', '#7a3b5e', '#a3866a', '#4f7a63', '#8a5a9e'];

export function TeamPage() {
  const { data, studioId, run, reload } = useAdmin();
  const [edit, setEdit] = useState<Staff | null>(null);
  const team = data.staff.filter((s) => s.studioId === studioId);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const save = async () => {
    if (!edit) return;
    const r = await run(() => api.saveStaff({ ...edit, id: edit.id || makeId(), name: edit.name.trim() }), 'Team member saved');
    if (r) {
      await reload();
      setEdit(null);
    }
  };

  return (
    <div>
      <div className="adm-actions-row">
        <p className="adm-muted">Working days and skills decide who can be booked online, and when.</p>
        <button
          type="button"
          className="adm-btn adm-btn--primary"
          onClick={() => setEdit({ id: '', name: '', role: '', studioId, categories: [], days: [1, 2, 3, 4, 5], color: colors[team.length % colors.length], active: true })}
        >
          + Add team member
        </button>
      </div>
      <div className="adm-team">
        {team.map((s) => (
          <button type="button" key={s.id} className={`adm-person${s.active ? '' : ' is-off'}`} onClick={() => setEdit({ ...s })}>
            <span className="adm-avatar" style={{ background: s.color }}>{s.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
            <strong>{s.name}</strong>
            <small>{s.role}{!s.active && ' · inactive'}</small>
            <span className="adm-days">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <i key={d} className={s.days.includes(d) ? 'on' : ''}>{dayNames[d][0]}</i>
              ))}
            </span>
            <span className="adm-chips">
              {s.categories.map((c) => <em key={c}>{serviceCategories.find((x) => x.id === c)?.label}</em>)}
            </span>
          </button>
        ))}
      </div>

      {edit && (
        <Drawer
          title={edit.id ? 'Edit team member' : 'New team member'}
          onClose={() => setEdit(null)}
          footer={
            <>
              <button type="button" className="adm-btn" onClick={() => setEdit(null)}>Cancel</button>
              <button type="button" className="adm-btn adm-btn--primary" onClick={save} disabled={!edit.name.trim()}>Save</button>
            </>
          }
        >
          <div className="adm-form">
            <Field label="Name"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus /></Field>
            <Field label="Role"><input value={edit.role} placeholder="e.g. Nail technician" onChange={(e) => setEdit({ ...edit, role: e.target.value })} /></Field>
            <Field label="Studio">
              <select value={edit.studioId} onChange={(e) => setEdit({ ...edit, studioId: e.target.value })}>
                {data.studios.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <div className="adm-field">
              <span>Calendar colour</span>
              <div className="adm-swatches">
                {colors.map((c) => (
                  <button type="button" key={c} style={{ background: c }} className={edit.color === c ? 'is-on' : ''} onClick={() => setEdit({ ...edit, color: c })} aria-label={`Colour ${c}`} />
                ))}
              </div>
            </div>
            <div className="adm-field adm-field--wide">
              <span>Working days</span>
              <div className="adm-daypick">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <label key={d} className={edit.days.includes(d) ? 'is-on' : ''}>
                    <input type="checkbox" checked={edit.days.includes(d)} onChange={() => setEdit({ ...edit, days: toggle(edit.days, d) })} />
                    {dayNames[d]}
                  </label>
                ))}
              </div>
            </div>
            <div className="adm-field adm-field--wide">
              <span>Does these treatments</span>
              <div className="adm-daypick">
                {serviceCategories.map((c) => (
                  <label key={c.id} className={edit.categories.includes(c.id) ? 'is-on' : ''}>
                    <input type="checkbox" checked={edit.categories.includes(c.id)} onChange={() => setEdit({ ...edit, categories: toggle(edit.categories, c.id) })} />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
            <label className="adm-check adm-field--wide"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Active (can be booked)</label>
          </div>
        </Drawer>
      )}
    </div>
  );
}
