import React, { useState } from 'react';
import { ClockIcon } from './Icons.jsx';
import { daysUntilFiling } from '../api.js';
import VisitEditor from './VisitEditor.jsx';

export default function Tours({ schools, visits, onSaveVisit }) {
  const [editing, setEditing] = useState(null); // schoolId

  const days = daysUntilFiling();
  const entries = schools
    .map((s) => ({ school: s, visit: visits.find((v) => v.schoolId === s.id) || null }))
    .filter(({ visit }) => visit && visit.status !== 'none');

  const dated = entries.filter((e) => e.visit.date).sort((a, b) => a.visit.date.localeCompare(b.visit.date));
  const undated = entries.filter((e) => !e.visit.date);
  const unplanned = schools.filter((s) => !entries.some((e) => e.school.id === s.id));

  const fmt = (d, opts) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, opts);
  const statusLabel = (st) => (st === 'to-book' ? 'To book' : st[0].toUpperCase() + st.slice(1));

  const Row = ({ school, visit }) => (
    <button className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => setEditing(school.id)}>
      <div className={`date-block${visit?.date && visit.status === 'booked' ? ' hot' : ''}`}>
        {visit?.date ? (
          <>
            <div className="dow">{fmt(visit.date, { weekday: 'short' }).toUpperCase()}</div>
            <div className="day">{new Date(visit.date + 'T12:00:00').getDate()}</div>
          </>
        ) : (
          <div className="dow">TBD</div>
        )}
      </div>
      <div style={{ flex: 1, textAlign: 'left' }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{school.name}</div>
        <div className="card-sub">{visit?.notes || (visit?.date ? fmt(visit.date, { month: 'long', day: 'numeric' }) : 'No date yet')}</div>
      </div>
      <span className={`status-pill status-${visit.status}`}>{statusLabel(visit.status)}</span>
    </button>
  );

  return (
    <div className="screen">
      <header className="page-head">
        <div className="kicker">College Tracker</div>
        <h1 className="page-title">Tour season</h1>
      </header>

      {days > 0 ? (
        <div className="banner">
          <ClockIcon />
          <div>
            <b>UC filing opens in {days} day{days === 1 ? '' : 's'}</b>
            <span>Nov 1 – Nov 30 · all campuses, one application</span>
          </div>
        </div>
      ) : (
        <div className="banner">
          <ClockIcon />
          <div>
            <b>UC filing is open</b>
            <span>Submit by Nov 30 · all campuses, one application</span>
          </div>
        </div>
      )}

      <div className="list">
        {dated.length > 0 && <div className="compare-label" style={{ border: 'none', padding: '4px 4px 0' }}>Scheduled</div>}
        {dated.map((e) => <Row key={e.school.id} {...e} />)}

        {undated.length > 0 && <div className="compare-label" style={{ border: 'none', padding: '10px 4px 0' }}>Needs a date</div>}
        {undated.map((e) => <Row key={e.school.id} {...e} />)}

        {unplanned.length > 0 && <div className="compare-label" style={{ border: 'none', padding: '10px 4px 0' }}>Not planned</div>}
        {unplanned.map((s) => (
          <button key={s.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12 }} onClick={() => setEditing(s.id)}>
            <div className="date-block"><div className="dow">—</div></div>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{s.name}</div>
              <div className="card-sub">Tap to plan a visit — or skip it</div>
            </div>
          </button>
        ))}
      </div>

      {editing && (
        <VisitEditor
          school={schools.find((s) => s.id === editing)}
          visit={visits.find((v) => v.schoolId === editing)}
          onSave={async (body) => { await onSaveVisit(editing, body); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
