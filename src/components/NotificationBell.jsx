import {useEffect, useRef, useState} from 'react';
import {isAdmin} from '../auth.js';
import {useNotifications} from '../useNotifications.js';
import {Icon} from './Icons.jsx';
import NotificationList from './NotificationList.jsx';

const SHOWN = 10;

// Clopoțelul din bara de sus: numărul de notificări necitite și, la click,
// ultimele notificări. Click pe o notificare duce la pagina ei.
export default function NotificationBell({user, onNavigate}) {
  const {
    items,
    unread,
    loaded,
    error,
    refresh,
    refreshIfStale,
    markRead,
    markAllRead,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Închide lista la click în afara ei sau la Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) refreshIfStale();
    setOpen(!open);
  }

  // O cerere nouă îl duce pe administrator la „Cereri de aprobare”;
  // restul (aprobată, respinsă, anulată) la „Rezervările mele”.
  function openNotification(n) {
    setOpen(false);
    const toApprovals = n.type === 'NEW_REQUEST' && isAdmin(user);
    onNavigate(toApprovals ? 'approvals' : 'reservations');
  }

  const label = unread ? `Notificări (${unread} necitite)` : 'Notificări';

  return (
    <div className="notif" ref={ref}>
      <button
        className="icon-btn notif-btn"
        aria-label={label}
        aria-expanded={open}
        onClick={toggle}
      >
        <Icon name="bell" size={17} />
        {unread > 0 && (
          <span className="notif-badge" aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="notif-menu" role="dialog" aria-label="Notificări">
          <div className="notif-head">
            <strong>Notificări</strong>
            {unread > 0 && (
              <button type="button" className="link" onClick={markAllRead}>
                Marchează toate ca citite
              </button>
            )}
          </div>
          <NotificationList
            items={items.slice(0, SHOWN)}
            loaded={loaded}
            error={error}
            onRetry={refresh}
            onRead={markRead}
            onOpen={openNotification}
          />
        </div>
      )}
    </div>
  );
}
