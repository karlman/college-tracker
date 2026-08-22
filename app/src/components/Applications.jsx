import React from 'react';
import { CalendarIcon } from './Icons.jsx';
import { daysUntilFiling } from '../api.js';

// v2 lands here before Nov 1: per-campus status, PIQ tracker, deadline dashboard.
export default function Applications() {
  const days = daysUntilFiling();
  return (
    <div className="screen">
      <header className="page-head">
        <div className="kicker">College Tracker</div>
        <h1 className="page-title">Applications</h1>
      </header>
      <div className="card" style={{ margin: '8px 16px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
        <CalendarIcon size={28} />
        <div className="section-title">Coming before filing opens</div>
        <div className="take-notes" style={{ marginTop: 0 }}>
          Application status per campus, the four PIQ essays (shared across every UC — write once, not nine times),
          and a deadline dashboard. {days > 0 ? `Filing opens in ${days} days.` : 'Filing is open now.'}
        </div>
      </div>
    </div>
  );
}
