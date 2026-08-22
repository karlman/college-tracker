import React from 'react';
import { STAR_PATH } from './Icons.jsx';

// Display-only star, supports fractional fill via gradient.
function Star({ size = 14, fill = 1, idx = 0 }) {
  const gid = `sg-${idx}-${Math.round(fill * 100)}`;
  if (fill <= 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="var(--dash)" strokeWidth="1.4">
        <path d={STAR_PATH} />
      </svg>
    );
  }
  if (fill >= 1) {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="var(--gold)">
        <path d={STAR_PATH} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20">
      <defs>
        <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
          <stop offset={`${fill * 100}%`} stopColor="var(--gold)" />
          <stop offset={`${fill * 100}%`} stopColor="var(--line)" />
        </linearGradient>
      </defs>
      <path d={STAR_PATH} fill={`url(#${gid})`} />
    </svg>
  );
}

export function StarRow({ value = 0, size = 14 }) {
  return (
    <span style={{ display: 'inline-flex', gap: 1 }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} idx={i} size={size} fill={Math.max(0, Math.min(1, value - i))} />
      ))}
    </span>
  );
}

// Interactive picker: big tap targets, tap same star again for half.
export function StarPicker({ value, onChange }) {
  return (
    <div className="star-row" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className="star-btn"
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(value === n ? n - 0.5 : n)}
        >
          <Star idx={`p${n}`} size={44} fill={Math.max(0, Math.min(1, (value || 0) - (n - 1)))} />
        </button>
      ))}
    </div>
  );
}
