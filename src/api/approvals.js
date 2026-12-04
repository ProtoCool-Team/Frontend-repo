// Aprobarea rezervărilor (doar administratori).
// Dacă VITE_USE_MOCK=true, se folosesc câteva cereri de test.
import {CATEGORY_FROM_API, request} from './resources.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Cererea de la backend (snake_case) în forma folosită de pagină.
function fromBackend(r) {
  return {
    id: r.reservation_id,
    start: new Date(r.start_time),
    end: new Date(r.end_time),
    purpose: r.purpose,
    status: r.decision || r.status,
    researcherName: r.researcher_name,
    researcherEmail: r.researcher_email,
    resourceName: r.resource_name,
    category: CATEGORY_FROM_API[r.resource_type] || r.resource_type,
    room: r.room ?? '',
    building: r.building ?? '',
    reason: r.reason ?? null,
    administratorName: r.administrator_name ?? null,
    decidedAt: r.decided_at ? new Date(r.decided_at) : null,
  };
}

const post = (path, body) =>
  request(path, {method: 'POST', body: JSON.stringify(body || {})});

const realApi = {
  // scope: 'mine' = resursele al căror responsabil sunt, 'all' = toate
  getPending: async (scope = 'mine') =>
    (await request(`/approvals?scope=${scope}`)).map(fromBackend),
  getRecent: async () => (await request('/approvals/recent')).map(fromBackend),
  approve: async (id) => fromBackend(await post(`/approvals/${id}/approve`)),
  reject: async (id, reason) =>
    fromBackend(await post(`/approvals/${id}/reject`, {reason})),
};

// ---------- Date de test (mock) ----------
const inHours = (h) => new Date(Date.now() + h * 3600 * 1000);
let mockPending = [
  ['m-1', 'Robot KUKA KR 6', 'ROBOT', 'Ana Popescu', 26, 'Calibrare braț'],
  ['m-2', 'Cluster GPU USV', 'COMPUTE', 'Dan Georgescu', 50, 'Antrenare'],
].map(([id, resourceName, category, researcherName, h, purpose]) => ({
  id,
  resourceName,
  category,
  researcherName,
  researcherEmail: '',
  purpose,
  start: inHours(h),
  end: inHours(h + 2),
  room: 'C102',
  building: 'Corp C',
  status: 'PENDING',
}));
let mockRecent = [];

const wait = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(value), 250));

function mockDecide(id, status, reason = null) {
  const found = mockPending.find((r) => r.id === id);
  mockPending = mockPending.filter((r) => r.id !== id);
  const decided = {...found, status, reason, decidedAt: new Date()};
  mockRecent = [decided, ...mockRecent];
  return wait(decided);
}

const mockApi = {
  getPending: () => wait([...mockPending]),
  getRecent: () => wait([...mockRecent]),
  approve: (id) => mockDecide(id, 'APPROVED'),
  reject: (id, reason) => mockDecide(id, 'REJECTED', reason),
};

export const approvalsApi = USE_MOCK ? mockApi : realApi;
