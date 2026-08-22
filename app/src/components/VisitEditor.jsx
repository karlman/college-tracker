import React, { useState } from 'react';

const STATUSES = [
  { id: 'to-book', label: 'To book' },
  { id: 'booked', label: 'Booked' },
  { id: 'done', label: 'Done' },
  { id: 'skipped', label: 'Skipped' },
];

export default function VisitEditor({ school, visit, onSave, onClose }) {
  const [date, setDate] = useState(visit?.date || '');
  const [status, setStatus] = useState(visit?.status && visit.status !== 'none' ? visit.status : 'to-book');
  const [link, setLink] = useState(visit?.link || '');
  const [notes, setNotes] = useState(visit?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ date: date || null, status, link: link.trim() || null, notes });
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="kicker">Tour</div>
        <div className="sheet-title">{school.name}</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
          <label style={{ fontSize: 13, fontWeight: 700 }}>
            Date
            <input type="date" className="input" style={{ marginTop: 6 }} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <div style={{ fontSize: 13, fontWeight: 700 }}>Status</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {STATUSES.map((s) => (
              <button key={s.id} className={`chip${status === s.id ? ' active' : ''}`} onClick={() => setStatus(s.id)}>
                {s.label}
              </button>
            ))}
          </div>

          <label style={{ fontSize: 13, fontWeight: 700 }}>
            Booking link
            <input type="url" className="input" style={{ marginTop: 6 }} placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
          </label>

          <label style={{ fontSize: 13, fontWeight: 700 }}>
            Notes
            <textarea className="textarea" style={{ marginTop: 6, minHeight: 56 }} placeholder="Time, who's going, parking…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>

        {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{error}</div>}

        <button className="cta" style={{ marginTop: 16 }} onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save tour'}
        </button>
      </div>
    </div>
  );
}
