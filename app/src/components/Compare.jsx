import React, { useState } from 'react';
import { STAR_PATH } from './Icons.jsx';
import { money, pct, familyAverage } from '../api.js';

const GoldStar = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="var(--gold)"><path d={STAR_PATH} /></svg>
);

export default function Compare({ schools, impressions, visits }) {
  // Default to the family's top three (four when the screen has room);
  // tapping a column header cycles it through the remaining schools.
  const slots = window.matchMedia('(min-width: 700px)').matches ? 4 : 3;
  const ranked = [...schools].sort(
    (a, b) => (familyAverage(impressions, b.id) ?? -1) - (familyAverage(impressions, a.id) ?? -1)
  );
  const [picks, setPicks] = useState(ranked.slice(0, slots).map((s) => s.id));

  const cycle = (slot) => {
    setPicks((prev) => {
      const current = prev[slot];
      const pool = schools.map((s) => s.id);
      let idx = pool.indexOf(current);
      for (let step = 0; step < pool.length; step += 1) {
        idx = (idx + 1) % pool.length;
        if (!prev.includes(pool[idx])) break;
      }
      const next = [...prev];
      next[slot] = pool[idx];
      return next;
    });
  };

  const cols = picks.map((id) => schools.find((s) => s.id === id)).filter(Boolean);
  const avgs = cols.map((s) => familyAverage(impressions, s.id));
  const bestAvg = Math.max(...avgs.map((a) => a ?? -1));
  const costs = cols.map((s) => s.totalCostResident);
  const bestCost = Math.min(...costs.filter((c) => c != null));

  const visitLabel = (s) => {
    const v = visits.find((x) => x.schoolId === s.id);
    if (!v || v.status === 'none') return { label: '—', cls: 'status-none' };
    const d = v.date ? new Date(v.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null;
    if (v.status === 'to-book') return { label: d || 'To book', cls: 'status-to-book' };
    return { label: d || v.status, cls: `status-${v.status}` };
  };

  return (
    <div className="screen">
      <header className="page-head">
        <div className="kicker">College Tracker</div>
        <h1 className="page-title">Compare</h1>
        <div className="page-sub">Tap a column header to swap campuses</div>
      </header>

      <div className="compare-card" style={{ '--cols': cols.length }}>
        <div className="compare-heads">
          {cols.map((s, i) => (
            <button key={s.id} className={`compare-head${avgs[i] != null && avgs[i] === bestAvg ? ' lead' : ''}`} onClick={() => cycle(i)}>
              <span style={{ fontFamily: 'var(--display)', fontSize: 15, fontWeight: 700, textAlign: 'center' }}>
                {s.name.replace(/^UC /, '')}
              </span>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--faint)' }}>tap to swap</span>
            </button>
          ))}
        </div>

        <div className="compare-label">Family average</div>
        <div className="compare-vals">
          {avgs.map((a, i) => (
            <span key={cols[i].id} className="compare-val" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              {a != null ? (<><GoldStar /> {a.toFixed(1)}</>) : '—'}
            </span>
          ))}
        </div>

        <div className="compare-label">Acceptance rate</div>
        <div className="compare-vals">
          {cols.map((s) => (
            <div key={s.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <span className="compare-val" style={{ color: s.acceptanceRate >= 0.35 ? 'var(--green)' : s.acceptanceRate < 0.2 ? 'var(--red)' : 'var(--ink)' }}>
                {pct(s.acceptanceRate)}
              </span>
              <span style={{ width: 56, height: 5, borderRadius: 3, background: 'var(--chip)', overflow: 'hidden', display: 'block' }}>
                <span style={{ display: 'block', width: `${Math.round((s.acceptanceRate || 0) * 100)}%`, height: 5, background: s.acceptanceRate >= 0.35 ? 'var(--green)' : 'var(--red)' }} />
              </span>
            </div>
          ))}
        </div>

        <div className="compare-label">Total cost / year</div>
        <div className="compare-vals">
          {cols.map((s) => (
            <span key={s.id} className="compare-val" style={{ color: s.totalCostResident === bestCost ? 'var(--green)' : 'var(--ink)' }}>
              {money(s.totalCostResident)}
            </span>
          ))}
        </div>

        <div className="compare-label">Average SAT (pre-2021)</div>
        <div className="compare-vals">
          {cols.map((s) => (
            <span key={s.id} className="compare-val">{s.satAvg ?? '—'}</span>
          ))}
        </div>

        <div className="compare-label">Tour</div>
        <div className="compare-vals" style={{ paddingBottom: 16 }}>
          {cols.map((s) => {
            const v = visitLabel(s);
            return (
              <span key={s.id} style={{ display: 'flex', justifyContent: 'center' }}>
                <span className={`status-pill ${v.cls}`}>{v.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      <div className="center-note">UC stopped using SAT/ACT in 2021 — scores shown only as a rough selectivity proxy.</div>
      <div className="center-note">Aid offers land in March — a net-cost row appears then.</div>
    </div>
  );
}
