import React, { useState } from 'react';
import Avatar from './Avatar.jsx';
import { STAR_PATH } from './Icons.jsx';
import { moneyK, pct, familyAverage } from '../api.js';

const GoldStar = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="var(--gold)"><path d={STAR_PATH} /></svg>
);

const FILTERS = [
  { id: 'all', label: 'All 9' },
  { id: 'touring', label: 'Touring' },
  { id: 'top', label: 'Top picks' },
];

export default function Campuses({ schools, impressions, visits, people, onOpen }) {
  const [filter, setFilter] = useState('all');

  const withMeta = schools.map((s) => ({
    school: s,
    avg: familyAverage(impressions, s.id),
    visit: visits.find((v) => v.schoolId === s.id),
    byPerson: people.map((p) => ({
      person: p,
      impression: impressions.find((i) => i.schoolId === s.id && i.personId === p.id) || null,
    })),
  }));

  const filtered = withMeta.filter(({ avg, visit }) => {
    if (filter === 'touring') return visit && ['to-book', 'booked'].includes(visit.status);
    if (filter === 'top') return avg != null && avg >= 4;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
  const topId = withMeta.reduce((best, m) => (m.avg != null && (best == null || m.avg > best.avg) ? m : best), null)?.school.id;

  return (
    <div className="screen">
      <header className="page-head" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div className="kicker">College Tracker</div>
          <h1 className="page-title">Campuses</h1>
        </div>
        <div style={{ display: 'flex' }}>
          {people.map((p, i) => (
            <span key={p.id} style={{ marginLeft: i ? -8 : 0 }}>
              <Avatar person={p} ring />
            </span>
          ))}
        </div>
      </header>

      <div className="chip-row">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip${filter === f.id ? ' active' : ''}`} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="list">
        {sorted.map(({ school, avg, visit, byPerson }) => (
          <button key={school.id} className="card" onClick={() => onOpen(school.id)}>
            <div className="card-top">
              <div>
                <div className="card-name">
                  {school.name}
                  {school.id === topId && <span className="badge">Family #1</span>}
                </div>
                <div className="card-sub">
                  {school.location}
                  {visit?.date ? ` · tour ${new Date(visit.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : ''}
                </div>
              </div>
              {avg != null && (
                <div className="rating-big">
                  <GoldStar />
                  {avg.toFixed(1)}
                </div>
              )}
            </div>
            <div className="facts">
              <span><b>{pct(school.acceptanceRate)}</b> accept</span>
              <span><b>{moneyK(school.totalCostResident)}</b>/yr</span>
              {school.satAvg && <span><b>{school.satAvg}</b> SAT (pre-'21)</span>}
            </div>
            <div className="person-chips">
              {byPerson.map(({ person, impression }) =>
                impression?.rating != null ? (
                  <span key={person.id} className="person-chip">
                    <Avatar person={person} size={18} /> {impression.rating.toFixed(1)}
                  </span>
                ) : (
                  <span key={person.id} className="person-chip empty">
                    {person.short} · not yet
                  </span>
                )
              )}
            </div>
          </button>
        ))}
        {!sorted.length && <div className="center-note">Nothing matches this filter yet.</div>}
      </div>
    </div>
  );
}
