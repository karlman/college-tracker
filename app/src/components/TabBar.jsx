import React from 'react';
import { CapIcon, CalendarIcon, CompareIcon, ChecklistIcon } from './Icons.jsx';

const TABS = [
  { id: 'campuses', label: 'Campuses', Icon: CapIcon },
  { id: 'tours', label: 'Tours', Icon: CalendarIcon },
  { id: 'compare', label: 'Compare', Icon: CompareIcon },
  { id: 'applications', label: 'Applications', Icon: ChecklistIcon },
];

export default function TabBar({ tab, onChange }) {
  return (
    <nav className="tabbar">
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} className={`tab${tab === id ? ' active' : ''}`} onClick={() => onChange(id)}>
          <Icon />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
