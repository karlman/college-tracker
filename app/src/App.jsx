import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import TabBar from './components/TabBar.jsx';
import Campuses from './components/Campuses.jsx';
import CampusDetail from './components/CampusDetail.jsx';
import Compare from './components/Compare.jsx';
import Tours from './components/Tours.jsx';
import Applications from './components/Applications.jsx';
import QuickRate from './components/QuickRate.jsx';

export default function App() {
  const [tab, setTab] = useState('campuses');
  const [openSchool, setOpenSchool] = useState(null); // school id or null
  const [rating, setRating] = useState(null); // school id being rated or null

  const [me, setMe] = useState(null);
  const [people, setPeople] = useState([]);
  const [schools, setSchools] = useState([]);
  const [impressions, setImpressions] = useState([]);
  const [visits, setVisits] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const meRes = await api.me();
      setMe(meRes.person);
      setPeople(meRes.people);
      const [s, i, v, q] = await Promise.all([api.schools(), api.impressions(), api.visits(), api.questions()]);
      setSchools(s.schools);
      setImpressions(i.impressions);
      setVisits(v.visits);
      setQuestions(q.questions);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function saveImpression(schoolId, body) {
    const { impression } = await api.saveImpression(schoolId, body);
    setImpressions((prev) => {
      const rest = prev.filter((i) => !(i.schoolId === schoolId && i.personId === impression.personId));
      return [...rest, impression];
    });
  }

  async function saveVisit(schoolId, body) {
    const { visit } = await api.saveVisit(schoolId, body);
    setVisits((prev) => [...prev.filter((v) => v.schoolId !== schoolId), visit]);
  }

  async function addQuestion(schoolId, text) {
    const { question } = await api.addQuestion(schoolId, text);
    setQuestions((prev) => [...prev, question]);
  }

  async function toggleQuestion(q) {
    const { question } = await api.updateQuestion(q.schoolId, q.id, { done: !q.done });
    setQuestions((prev) => prev.map((x) => (x.id === question.id ? question : x)));
  }

  if (loading) return <div className="shell"><div className="loading">Loading…</div></div>;

  if (error) {
    const notInvited = error.status === 403;
    return (
      <div className="shell">
        <div className="error-box">
          {notInvited ? (
            <>
              <b>You&rsquo;re signed in, but not on the family roster yet.</b>
              <br />Ask Karl to add your login email, then reload.
              {error.detail && (
                <div className="error-detail">
                  <br />Details for Karl:
                  <br />Signed in as: <code>{String(error.detail.seenAs ?? 'unknown')}</code> via <code>{String(error.detail.identityProvider ?? 'unknown')}</code>
                  <br />Auth header present: <code>{String(error.detail.hasPrincipalHeader)}</code>
                  <br />Roster: <code>{String(error.detail.rosterSource)}</code>, valid array: <code>{String(error.detail.rosterIsArray)}</code>, entries: <code>{String(error.detail.rosterSize ?? '?')}</code>
                </div>
              )}
            </>
          ) : (
            <>
              <b>Couldn&rsquo;t load the app.</b>
              <br />{error.message}
              {import.meta.env.DEV && (
                <>
                  <br /><br />Local dev: start the API with <code>func start</code> in <code>/api</code> (or run
                  <code> swa start</code>), and set <code>DEV_USER=dev@local</code> for a mock login.
                </>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  const school = openSchool ? schools.find((s) => s.id === openSchool) : null;
  const ratingSchool = rating ? schools.find((s) => s.id === rating) : null;
  const myImpression = ratingSchool ? impressions.find((i) => i.schoolId === rating && i.personId === me.id) : null;

  return (
    <div className="shell">
      {school ? (
        <CampusDetail
          school={school}
          impressions={impressions}
          visits={visits}
          questions={questions}
          people={people}
          me={me}
          onBack={() => setOpenSchool(null)}
          onRate={(id) => setRating(id)}
          onSaveVisit={saveVisit}
          onAddQuestion={addQuestion}
          onToggleQuestion={toggleQuestion}
        />
      ) : tab === 'campuses' ? (
        <Campuses schools={schools} impressions={impressions} visits={visits} people={people} onOpen={setOpenSchool} />
      ) : tab === 'tours' ? (
        <Tours schools={schools} visits={visits} onSaveVisit={saveVisit} />
      ) : tab === 'compare' ? (
        <Compare schools={schools} impressions={impressions} visits={visits} />
      ) : (
        <Applications />
      )}

      {!school && <TabBar tab={tab} onChange={setTab} />}
      {school && <TabBar tab={tab} onChange={(t) => { setOpenSchool(null); setTab(t); }} />}

      {ratingSchool && (
        <QuickRate
          school={ratingSchool}
          person={me}
          existing={myImpression}
          onSave={(body) => saveImpression(rating, body)}
          onClose={() => setRating(null)}
        />
      )}
    </div>
  );
}
