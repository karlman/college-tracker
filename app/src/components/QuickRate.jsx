import React, { useState } from 'react';
import { StarPicker } from './Stars.jsx';

// The zero-friction sheet: stars + chips, done in a parking lot.
const PRO_SUGGESTIONS = ['Beautiful campus', 'Felt safe', 'Good dorms', 'Great programs', 'Good food', 'Friendly people', 'Close to home'];
const CON_SUGGESTIONS = ['Far from home', 'Too big', 'Too remote', 'No AC in dorms', 'Party rep', 'Hard to get around'];

export default function QuickRate({ school, person, existing, onSave, onClose }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [pros, setPros] = useState(existing?.pros ?? []);
  const [cons, setCons] = useState(existing?.cons ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (list, setList, tag) =>
    setList(list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]);

  // Show suggestions plus anything custom already saved.
  const proTags = [...new Set([...PRO_SUGGESTIONS, ...pros])];
  const conTags = [...new Set([...CON_SUGGESTIONS, ...cons])];

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave({ rating: rating || null, pros, cons, notes });
      onClose();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="kicker">Quick impression</div>
        <div className="sheet-title">How was {school.name.replace(/^UC /, '')}?</div>
        <div className="page-sub" style={{ marginBottom: 10 }}>
          Logging as <b style={{ color: 'var(--ink)' }}>{person.name}</b> · takes 30 seconds
        </div>

        <StarPicker value={rating} onChange={setRating} />

        <div style={{ margin: '12px 0 6px', fontSize: 13, fontWeight: 700, color: 'var(--green)' }}>What worked</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {proTags.map((t) => (
            <button key={t} className={`tag-btn${pros.includes(t) ? ' pro-on' : ''}`} onClick={() => toggle(pros, setPros, t)}>
              {t}
            </button>
          ))}
        </div>

        <div style={{ margin: '14px 0 6px', fontSize: 13, fontWeight: 700, color: 'var(--red)' }}>What didn&rsquo;t</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {conTags.map((t) => (
            <button key={t} className={`tag-btn${cons.includes(t) ? ' con-on' : ''}`} onClick={() => toggle(cons, setCons, t)}>
              {t}
            </button>
          ))}
        </div>

        <textarea
          className="textarea"
          style={{ marginTop: 14 }}
          placeholder="Anything else? (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {error && <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{error}</div>}

        <button className="cta" style={{ marginTop: 14 }} onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save impression'}
        </button>
      </div>
    </div>
  );
}
