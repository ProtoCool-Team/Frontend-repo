// Notificările utilizatorului curent (GET /me/notifications ...).
// Dacă VITE_USE_MOCK=true, se folosesc câteva notificări de test.
import {request, wait} from './resources.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Notificarea de la backend (snake_case) în forma folosită de interfață.
function fromBackend(n) {
  return {
    id: n.notification_id,
    reservationId: n.reservation_id,
    type: n.type,
    message: n.message,
    sentAt: new Date(n.sent_at),
    read: Boolean(n.read_at),
  };
}

const realApi = {
  list: async (limit = 20) =>
    (await request(`/me/notifications?limit=${limit}`)).map(fromBackend),
  unreadCount: async () =>
    (await request('/me/notifications/unread-count')).count,
  markRead: async (id) =>
    fromBackend(
      await request(`/me/notifications/${id}/read`, {method: 'POST'}),
    ),
  markAllRead: (upTo) =>
    request('/me/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify(upTo ? {up_to: upTo} : {}),
    }),
};

// ---------- Date de test (mock) ----------
const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000);
const mockItem = (id, type, message, minutes, read = false) => ({
  id,
  reservationId: null,
  type,
  message,
  sentAt: minutesAgo(minutes),
  read,
});
let mockItems = [
  mockItem(
    'n-1',
    'APPROVED',
    'Rezervarea pentru „Robot KUKA KR 6” din 8 dec., 10:00 a fost aprobată.',
    12,
  ),
  mockItem(
    'n-2',
    'CANCELLED',
    'Rezervarea pentru „Cluster GPU USV” din 9 dec., 14:00 a fost anulată: ' +
      'resursa este indisponibilă în acea perioadă (Defect).',
    180,
  ),
  mockItem(
    'n-3',
    'REJECTED',
    'Rezervarea pentru „Osciloscop Keysight” din 5 dec., 09:00 a fost ' +
      'respinsă: resursa este rezervată pentru un curs.',
    60 * 30,
    true,
  ),
];

const mockApi = {
  list: (limit = 20) => wait(mockItems.slice(0, limit).map((n) => ({...n}))),
  unreadCount: () => wait(mockItems.filter((n) => !n.read).length),
  markRead: (id) => {
    mockItems = mockItems.map((n) => (n.id === id ? {...n, read: true} : n));
    return wait(mockItems.find((n) => n.id === id));
  },
  markAllRead: () => {
    mockItems = mockItems.map((n) => ({...n, read: true}));
    return wait({updated: mockItems.length});
  },
};

export const notificationsApi = USE_MOCK ? mockApi : realApi;
