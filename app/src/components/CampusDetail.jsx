import React, { useState } from 'react';
import Avatar from './Avatar.jsx';
import { StarRow } from './Stars.jsx';
import { BackIcon, CheckIcon } from './Icons.jsx';
import { money, moneyK, pct, familyAverage } from '../api.js';
import VisitEditor from './VisitEditor.jsx';

export default function CampusDetail({ school, impressions, visits, questions, people, me, onBack, onRate, onSaveVisit, onAddQuestion, onToggleQuestion }) {
  const [newQ, setNewQ] = useState('');
  const [addingQ, setAddingQ] = useState(false);
  const [editVisit, setEditVisit] = useState(false);

  const visit = visits.find((v) => v.schoolId === school.id);
  const qs = questions.filter((q) => q.schoolId === school.id);
  const avg = familyAverage(impressions, school.id);
  const topOverall = avg != null && avg >= 4.5;

  async function submitQuestion() {
    const text = newQ.trim();
    if (!text) return;
    await onAddQuestion(school.id, text);
    setNewQ('');
    setAddingQ(false);
  }

  return (
    <div className="screen">
      <div className="detail-head">
        <div className="detail-nav">
          <button onClick={onBack} aria-label="Back" style={{ color: 'var(--paper)', minWidth: 44, minHeight: 44, display: 'flex', alignItems: 'center' }}>
            <BackIcon />
          </button>
          {topOverall && <span className="badge" style={{ background: 'var(--gold)', color: 'var(--ink)' }}>Family favorite</span>}
        </div>
        <div className="detail-name">{school.name}</div>
        <div className="detail-sub">
          {school.location}
          {school.enrollment ? ` · ${Math.round(school.enrollment).toLocaleString()} students` : ''}
        </div>
        <div className="stat-grid">
          <div className="stat"><b>{pct(school.acceptanceRate)}</b><span>accept</span></div>
          <div className="stat"><b>{moneyK(school.totalCostResident)}</b><span>per year</span></div>
          <div className="stat"><b>{school.satAvg ?? '—'}</b><span>SAT (pre-'21)</span></div>
          <div className="stat"><b>{school.summerAvgHighF ? `${Math.round(school.summerAvgHighF)}°` : '—'}</b><span>summer</span></div>
        </div>
      </div>

      <div className="list">
        {/* Family take */}
        <div className="card">
          <div className="section-title" style={{ marginBottom: 12 }}>The family&rsquo;s take</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {people.map((p) => {
              const imp = impressions.find((i) => i.schoolId === school.id && i.personId === p.id);
              const mine = p.id === me.id;
              if (!imp || imp.rating == null) {
                return (
                  <div key={p.id} className="take-row" style={{ alignItems: 'center' }}>
                    <Avatar person={p} />
                    {mine ? (
                      <button className="cta-dashed" onClick={() => onRate(school.id)}>Add your rating</button>
                    ) : (
                      <div style={{ color: 'var(--faint)', fontSize: 13 }}>{p.name} hasn&rsquo;t rated yet</div>
                    )}
                  </div>
                );
              }
              return (
                <div key={p.id} className="take-row">
                  <Avatar person={p} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className="take-name">{p.name}</span>
                      <StarRow value={imp.rating} />
                      {mine && (
                        <button style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold-txt)' }} onClick={() => onRate(school.id)}>
                          Edit
                        </button>
                      )}
                    </div>
                    {imp.notes && <div className="take-notes">&ldquo;{imp.notes}&rdquo;</div>}
                    {(imp.pros.length > 0 || imp.cons.length > 0) && (
                      <div className="pill-row">
                        {imp.pros.map((t) => <span key={`p-${t}`} className="pill pro">{t}</span>)}
                        {imp.cons.map((t) => <span key={`c-${t}`} className="pill con">{t}</span>)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tour */}
        <button className="card" onClick={() => setEditVisit(true)} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {visit?.date ? (
            <>
              <div className="date-block hot">
                <div className="dow">{new Date(visit.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</div>
                <div className="day">{new Date(visit.date + 'T12:00:00').getDate()}</div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  Campus tour · {new Date(visit.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' })}
                </div>
                {visit.notes && <div className="card-sub">{visit.notes}</div>}
              </div>
              <span className={`status-pill status-${visit.status}`}>{visit.status === 'to-book' ? 'To book' : visit.status[0].toUpperCase() + visit.status.slice(1)}</span>
            </>
          ) : (
            <div className="cta-dashed">Plan a tour</div>
          )}
        </button>

        {/* Questions */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div className="section-title">Ask on the tour</div>
            <button style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold-txt)', minHeight: 44, minWidth: 44 }} onClick={() => setAddingQ(true)}>
              + Add
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {qs.map((q) => (
              <button key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', minHeight: 32 }} onClick={() => onToggleQuestion(q)}>
                <span className={`checkbox${q.done ? ' on' : ''}`}>{q.done && <CheckIcon />}</span>
                <span style={{ fontSize: 13.5, lineHeight: 1.35, textDecoration: q.done ? 'line-through' : 'none', color: q.done ? 'var(--faint)' : 'var(--ink)' }}>
                  {q.text}
                </span>
              </button>
            ))}
            {!qs.length && !addingQ && <div style={{ fontSize: 13, color: 'var(--faint)' }}>No questions yet — add the things to ask while you&rsquo;re there.</div>}
            {addingQ && (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  autoFocus
                  placeholder="What should we ask?"
                  value={newQ}
                  onChange={(e) => setNewQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitQuestion()}
                />
                <button className="chip active" onClick={submitQuestion}>Add</button>
              </div>
            )}
          </div>
        </div>

        {/* Cost breakdown */}
        {school.costBreakdown && (
          <div className="card">
            <div className="section-title" style={{ marginBottom: 4 }}>What a year costs</div>
            <div className="card-sub" style={{ marginBottom: 10 }}>
              CA resident, living on campus · official {school.costBreakdown.cycle} budget
            </div>
            {[
              ['Tuition & fees', school.costBreakdown.tuitionFees],
              ['Housing & food', school.costBreakdown.housingFood],
              ['Books & supplies', school.costBreakdown.booksSupplies],
              ['Personal', school.costBreakdown.personal],
              ['Transportation', school.costBreakdown.transportation],
              ['Health insurance (UC SHIP)*', school.costBreakdown.healthInsurance],
            ].filter(([, v]) => v != null).map(([label, v]) => (
              <div key={label} className="cost-row">
                <span>{label}</span>
                <b>{money(v)}</b>
              </div>
            ))}
            <div className="cost-row total">
              <span>Total</span>
              <b>{money(school.totalCostResident)}</b>
            </div>
            {school.costBreakdown.healthInsurance != null && (
              <div className="take-notes" style={{ marginTop: 8 }}>
                *SHIP is waivable if she stays on the family health plan — subtract it for our real number.
              </div>
            )}
            {school.costBreakdown.note && (
              <div className="take-notes" style={{ marginTop: 6 }}>{school.costBreakdown.note}</div>
            )}
          </div>
        )}

        {/* Reference */}
        {school.programs?.length > 0 && (
          <div className="card">
            <div className="section-title" style={{ marginBottom: 8 }}>Known for</div>
            <div className="pill-row">
              {school.programs.map((p) => <span key={p} className="pill" style={{ background: 'var(--chip)', color: 'var(--muted)' }}>{p}</span>)}
            </div>
            {school.dorms && <div className="take-notes" style={{ marginTop: 10 }}>{school.dorms}</div>}
            {school.admissionDates && (
              <div className="take-notes" style={{ marginTop: 10, whiteSpace: 'pre-line' }}>{school.admissionDates}</div>
            )}
          </div>
        )}
      </div>

      {editVisit && (
        <VisitEditor
          school={school}
          visit={visit}
          onSave={async (body) => { await onSaveVisit(school.id, body); setEditVisit(false); }}
          onClose={() => setEditVisit(false)}
        />
      )}
    </div>
  );
}
