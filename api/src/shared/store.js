'use strict';
// Data layer with two backends:
//  - Cosmos DB when COSMOS_CONNECTION_STRING is set (production)
//  - a JSON file under api/.local-data/ otherwise (local dev; seeded with
//    Kylie's ratings imported from the original spreadsheet)
// Both expose the same async surface, so the functions never care which is live.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_NAME = process.env.COSMOS_DB_NAME || 'college-tracker';
const CONTAINERS = { impressions: '/schoolId', visits: '/schoolId', questions: '/schoolId' };

// ---------- Cosmos backend ----------
function cosmosStore(connectionString) {
  const { CosmosClient } = require('@azure/cosmos');
  const client = new CosmosClient(connectionString);
  let ready = null;

  async function init() {
    if (!ready) {
      ready = (async () => {
        const { database } = await client.databases.createIfNotExists({ id: DB_NAME });
        const handles = {};
        for (const [id, partitionKey] of Object.entries(CONTAINERS)) {
          const { container } = await database.containers.createIfNotExists({ id, partitionKeyPath: partitionKey ? [partitionKey] : undefined, partitionKey: { paths: [partitionKey] } });
          handles[id] = container;
        }
        return handles;
      })();
    }
    return ready;
  }

  async function listAll(containerId) {
    const c = (await init())[containerId];
    const { resources } = await c.items.query('SELECT * FROM c').fetchAll();
    return resources;
  }
  async function upsert(containerId, item) {
    const c = (await init())[containerId];
    const { resource } = await c.items.upsert(item);
    return resource;
  }
  async function getItem(containerId, id, pk) {
    const c = (await init())[containerId];
    try {
      const { resource } = await c.item(id, pk).read();
      return resource || null;
    } catch (e) {
      if (e.code === 404) return null;
      throw e;
    }
  }
  return { listAll, upsert, getItem };
}

// ---------- Local file backend ----------
function fileStore() {
  const dir = path.join(__dirname, '..', '..', '.local-data');
  const file = path.join(dir, 'store.json');

  function load() {
    if (!fs.existsSync(file)) {
      fs.mkdirSync(dir, { recursive: true });
      const seedPath = path.join(__dirname, '..', 'data', 'impressions.seed.json');
      const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8')).map((i) => ({ ...i, id: `${i.schoolId}:${i.personId}`, updatedAt: null }));
      const initial = { impressions: seed, visits: [], questions: [] };
      fs.writeFileSync(file, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  function save(data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }

  return {
    async listAll(containerId) { return load()[containerId] || []; },
    async upsert(containerId, item) {
      const data = load();
      const list = data[containerId] || (data[containerId] = []);
      const idx = list.findIndex((x) => x.id === item.id);
      if (idx >= 0) list[idx] = item; else list.push(item);
      save(data);
      return item;
    },
    async getItem(containerId, id) {
      const data = load();
      return (data[containerId] || []).find((x) => x.id === id) || null;
    },
  };
}

const backend = process.env.COSMOS_CONNECTION_STRING
  ? cosmosStore(process.env.COSMOS_CONNECTION_STRING)
  : fileStore();

// ---------- Domain operations ----------
const store = {
  async listImpressions() { return backend.listAll('impressions'); },

  async upsertImpression({ schoolId, personId, rating, notes, pros, cons }) {
    const item = {
      id: `${schoolId}:${personId}`,
      schoolId,
      personId,
      rating: rating == null ? null : Number(rating),
      notes: String(notes || ''),
      pros: Array.isArray(pros) ? pros.map(String) : [],
      cons: Array.isArray(cons) ? cons.map(String) : [],
      updatedAt: new Date().toISOString(),
    };
    return backend.upsert('impressions', item);
  },

  async listVisits() { return backend.listAll('visits'); },

  async upsertVisit({ schoolId, date, status, notes, link, updatedBy }) {
    const item = {
      id: schoolId,
      schoolId,
      date: date || null,
      status: status || 'none', // none | to-book | booked | done | skipped
      notes: String(notes || ''),
      link: link || null,
      updatedBy: updatedBy || null,
      updatedAt: new Date().toISOString(),
    };
    return backend.upsert('visits', item);
  },

  async listQuestions() { return backend.listAll('questions'); },

  async addQuestion({ schoolId, text, askedBy }) {
    const item = {
      id: crypto.randomUUID(),
      schoolId,
      text: String(text || '').trim(),
      askedBy: askedBy || null,
      done: false,
      answer: '',
      createdAt: new Date().toISOString(),
    };
    if (!item.text) { const e = new Error('Question text is required'); e.status = 400; throw e; }
    return backend.upsert('questions', item);
  },

  async updateQuestion(id, schoolId, patch) {
    const existing = await backend.getItem('questions', id, schoolId);
    if (!existing) { const e = new Error('Question not found'); e.status = 404; throw e; }
    const next = { ...existing };
    if (patch.done !== undefined) next.done = Boolean(patch.done);
    if (patch.answer !== undefined) next.answer = String(patch.answer);
    if (patch.text !== undefined) next.text = String(patch.text);
    return backend.upsert('questions', next);
  },
};

module.exports = store;
