'use strict';
const fs = require('fs');
const path = require('path');

// Family roster: maps login emails to app identities.
// Prefer the FAMILY_JSON app setting (so real emails never live in the repo);
// falls back to the sample file for local dev.
function familyRoster() {
  if (process.env.FAMILY_JSON) {
    try {
      const parsed = JSON.parse(process.env.FAMILY_JSON);
      // Tolerate PowerShell 5.1's {"value":[...],"Count":N} array wrapping.
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.value)) return parsed.value;
      console.error('FAMILY_JSON is not an array — falling back to sample roster');
    }
    catch { console.error('FAMILY_JSON is not valid JSON — falling back to sample roster'); }
  }
  const p = path.join(__dirname, '..', 'data', 'family.sample.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

// SWA forwards the authenticated user in this header on every API call.
function getPrincipal(request) {
  const header = request.headers.get('x-ms-client-principal');
  if (header) {
    try {
      const decoded = JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
      return decoded || null;
    } catch { return null; }
  }
  // Local dev without the SWA emulator: set DEV_USER to an email from the roster.
  if (process.env.DEV_USER) {
    return { identityProvider: 'dev', userId: 'dev', userDetails: process.env.DEV_USER, userRoles: ['authenticated', 'family'] };
  }
  return null;
}

// Resolve the logged-in principal to a family member. null = not on the roster.
function resolvePerson(principal) {
  if (!principal || !principal.userDetails) return null;
  const email = String(principal.userDetails).toLowerCase();
  const match = familyRoster().find((m) => m.email.toLowerCase() === email);
  if (!match) return null;
  return { id: match.personId, name: match.name, short: match.short, color: match.color };
}

// Standard guard used by every endpoint.
function requirePerson(request) {
  const principal = getPrincipal(request);
  const person = resolvePerson(principal);
  if (!person) {
    const err = new Error('Signed in, but not on the family roster');
    err.status = 403;
    // Diagnostic detail: shows the caller only their OWN identity as the API
    // saw it (never other roster emails), plus enough roster metadata to tell
    // a matching problem from a config problem.
    let roster;
    try { roster = familyRoster(); } catch { roster = null; }
    err.detail = {
      seenAs: principal?.userDetails ?? null,
      identityProvider: principal?.identityProvider ?? null,
      hasPrincipalHeader: Boolean(request.headers.get('x-ms-client-principal')),
      rosterSource: process.env.FAMILY_JSON ? 'FAMILY_JSON' : 'sample-file',
      rosterIsArray: Array.isArray(roster),
      rosterSize: Array.isArray(roster) ? roster.length : null,
    };
    throw err;
  }
  return { principal, person };
}

function errorResponse(err) {
  const status = err.status || 500;
  const body = { error: err.message || 'Server error' };
  if (err.detail) body.detail = err.detail;
  return { status, jsonBody: body };
}

module.exports = { getPrincipal, resolvePerson, requirePerson, errorResponse, familyRoster };
