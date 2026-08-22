import React from 'react';

export default function Avatar({ person, size = 34, ring = false }) {
  if (!person) return null;
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: person.color,
        color: person.color === '#d9a13f' ? 'var(--ink)' : 'var(--paper)',
        border: ring ? '2px solid var(--paper)' : 'none',
      }}
    >
      {person.short}
    </span>
  );
}
