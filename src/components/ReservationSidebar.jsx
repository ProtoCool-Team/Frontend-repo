import {useState} from 'react';
import {useNotifications} from '../useNotifications.js';
import {Icon} from './Icons.jsx';
import NotificationList from './NotificationList.jsx';

// Coloana din dreapta a paginii „Rezervările mele”.
//
// TODO (coleg): MiniCalendar – luna curentă, cu puncte colorate în zilele
// cu rezervări (verde = activă, albastru = aprobată, portocaliu = în
// așteptare). Primește `items` (rezervările, cu shownStatus).
function Placeholder({title}) {
  return (
    <div className="panel rs-side-panel">
      <h3>{title}</h3>
      <p className="muted">În lucru – vezi TODO în ReservationSidebar.jsx.</p>
    </div>
  );
}

const PANEL_SHOWN = 4;

// Ultimele notificări ale utilizatorului; „Vezi ultimele N” le arată pe
// toate cele încărcate (cel mult 20).
function NotificationsPanel() {
  const {items, unread, loaded, error, refresh, markRead, markAllRead} =
    useNotifications();
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, PANEL_SHOWN);

  return (
    <div className="panel rs-side-panel">
      <div className="notif-head">
        <h3>
          Notificări
          {unread > 0 && <span className="notif-count">{unread}</span>}
        </h3>
        {unread > 0 && (
          <button type="button" className="link" onClick={markAllRead}>
            Marchează citite
          </button>
        )}
      </div>
      <NotificationList
        items={shown}
        loaded={loaded}
        error={error}
        onRetry={refresh}
        onRead={markRead}
      />
      {items.length > PANEL_SHOWN && (
        <button
          type="button"
          className="link notif-more"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? 'Arată mai puține' : `Vezi ultimele ${items.length}`}
        </button>
      )}
    </div>
  );
}

export default function ReservationSidebar() {
  return (
    <aside className="rs-side">
      <Placeholder title="Calendar" />
      <NotificationsPanel />
      {/* Baza de date nu permite rezervări suprapuse pe aceeași resursă
          (constrângerea no_overlapping_reservations). */}
      <div className="rs-no-overlap">
        <Icon name="check" size={16} />
        <div>
          <strong>Nicio suprapunere</strong>
          <p>Sistemul verifică automat disponibilitatea resurselor.</p>
        </div>
      </div>
    </aside>
  );
}
