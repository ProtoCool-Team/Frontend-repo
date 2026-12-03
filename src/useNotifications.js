// Starea comună a notificărilor: clopoțelul din bara de sus și panoul din
// „Rezervările mele” citesc aceleași date, așa că o notificare citită
// într-un loc apare citită și în celălalt. Se reîncarcă la fiecare minut
// (doar cât tab-ul e vizibil) și când fereastra revine în prim-plan.
import {useEffect, useSyncExternalStore} from 'react';
import {notificationsApi} from './api/notifications.js';

const REFRESH_MS = 60 * 1000;
const LIST_LIMIT = 20;
// La deschiderea clopoțelului nu reîncărcăm date mai noi de atât.
const FRESH_MS = 15 * 1000;

const INITIAL = {items: [], unread: 0, loaded: false, error: ''};
let state = INITIAL;
const listeners = new Set();
let users = 0;
let timer = null;
// Numărul ultimei cereri de reîncărcare: doar răspunsul ei se folosește.
let latest = 0;
// Câte marcări ca citită așteaptă încă serverul. Cât timp sunt, o
// reîncărcare poate aduce date dinaintea lor, așa că nu se folosește; după
// ultima marcare se reîncarcă oricum.
let pending = 0;
// Crește la oprire (deconectare): o marcare pornită înainte nu mai atinge
// starea contului următor.
let session = 0;
let lastRefreshAt = 0;

function setState(patch) {
  state = {...state, ...patch};
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function refresh() {
  lastRefreshAt = Date.now();
  latest += 1;
  const started = latest;
  try {
    const [items, unread] = await Promise.all([
      notificationsApi.list(LIST_LIMIT),
      notificationsApi.unreadCount(),
    ]);
    if (started === latest && !pending) {
      setState({items, unread, loaded: true, error: ''});
    }
  } catch (e) {
    if (started === latest) setState({loaded: true, error: e.message});
  }
}

// Întâi în interfață, apoi pe server. După ultima marcare în curs
// reîncărcăm de la server: corectează o eroare și aduce notificările
// sosite între timp.
async function optimistic(patch, save) {
  const started = session;
  pending += 1;
  setState(patch);
  try {
    await save();
  } catch {
    // reîncărcarea de mai jos readuce starea reală
  }
  if (started !== session) return;
  pending -= 1;
  if (!pending) refresh();
}

function markRead(id) {
  const target = state.items.find((n) => n.id === id);
  if (!target || target.read) return;
  optimistic(
    {
      items: state.items.map((n) => (n.id === id ? {...n, read: true} : n)),
      unread: Math.max(0, state.unread - 1),
    },
    () => notificationsApi.markRead(id),
  );
}

// Marchează doar până la cea mai nouă notificare afișată; una sosită
// între timp rămâne necitită.
function markAllRead() {
  const upTo = state.items[0]?.id;
  optimistic(
    {items: state.items.map((n) => ({...n, read: true})), unread: 0},
    () => notificationsApi.markAllRead(upTo),
  );
}

// Reîncarcă doar dacă datele sunt mai vechi de FRESH_MS.
function refreshIfStale() {
  if (Date.now() - lastRefreshAt > FRESH_MS) refresh();
}

function onTick() {
  if (!document.hidden) refresh();
}

// Primul component care folosește notificările pornește reîncărcarea
// periodică; ultimul care dispare o oprește.
function start() {
  users += 1;
  if (users > 1) return;
  refresh();
  timer = setInterval(onTick, REFRESH_MS);
  window.addEventListener('focus', refreshIfStale);
}

function stop() {
  users -= 1;
  if (users > 0) return;
  clearInterval(timer);
  window.removeEventListener('focus', refreshIfStale);
  latest += 1;
  session += 1;
  pending = 0;
  // La deconectare și reconectare cu alt cont nu rămân datele vechi.
  state = INITIAL;
  lastRefreshAt = 0;
}

export function useNotifications() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    start();
    return stop;
  }, []);
  return {...snapshot, refresh, refreshIfStale, markRead, markAllRead};
}
