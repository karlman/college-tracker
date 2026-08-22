'use strict';
const { app } = require('@azure/functions');
const schools = require('./data/schools.json');
const store = require('./shared/store');
const { requirePerson, errorResponse, familyRoster } = require('./shared/auth');

// Every endpoint requires a rostered family member. SWA's route rules only
// require "authenticated" (any Microsoft account) — the roster below is the
// real access boundary, so never trust the front end.

app.http('me', {
  route: 'me',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const { principal, person } = requirePerson(request);
      const people = familyRoster().map(({ personId, name, short, color }) => ({ id: personId, name, short, color }))
        // de-dup roster entries that map to the same person (e.g. dev@local)
        .filter((p, i, arr) => arr.findIndex((q) => q.id === p.id) === i);
      return { jsonBody: { person, login: principal.userDetails, people } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('schools', {
  route: 'schools',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      requirePerson(request);
      return { jsonBody: { schools } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('impressions-list', {
  route: 'impressions',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      requirePerson(request);
      return { jsonBody: { impressions: await store.listImpressions() } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('impressions-upsert', {
  route: 'impressions/{schoolId}',
  methods: ['PUT'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const { person } = requirePerson(request);
      const schoolId = request.params.schoolId;
      if (!schools.some((s) => s.id === schoolId)) { const e = new Error('Unknown school'); e.status = 404; throw e; }
      const body = await request.json();
      // personId always comes from the authenticated user — you rate as yourself.
      const saved = await store.upsertImpression({ ...body, schoolId, personId: person.id });
      return { jsonBody: { impression: saved } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('visits-list', {
  route: 'visits',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      requirePerson(request);
      return { jsonBody: { visits: await store.listVisits() } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('visits-upsert', {
  route: 'visits/{schoolId}',
  methods: ['PUT'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const { person } = requirePerson(request);
      const schoolId = request.params.schoolId;
      if (!schools.some((s) => s.id === schoolId)) { const e = new Error('Unknown school'); e.status = 404; throw e; }
      const body = await request.json();
      const saved = await store.upsertVisit({ ...body, schoolId, updatedBy: person.id });
      return { jsonBody: { visit: saved } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('questions-list', {
  route: 'questions',
  methods: ['GET'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      requirePerson(request);
      return { jsonBody: { questions: await store.listQuestions() } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('questions-add', {
  route: 'questions',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const { person } = requirePerson(request);
      const body = await request.json();
      if (!schools.some((s) => s.id === body.schoolId)) { const e = new Error('Unknown school'); e.status = 404; throw e; }
      const saved = await store.addQuestion({ schoolId: body.schoolId, text: body.text, askedBy: person.id });
      return { status: 201, jsonBody: { question: saved } };
    } catch (err) { return errorResponse(err); }
  },
});

app.http('questions-update', {
  route: 'questions/{schoolId}/{id}',
  methods: ['PATCH'],
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      requirePerson(request);
      const body = await request.json();
      const saved = await store.updateQuestion(request.params.id, request.params.schoolId, body);
      return { jsonBody: { question: saved } };
    } catch (err) { return errorResponse(err); }
  },
});
