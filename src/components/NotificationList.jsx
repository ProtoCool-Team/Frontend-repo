import {formatDate} from '../availability.js';
import {RESERVATION_STATUS} from '../reservationStatus.js';

// Eticheta fiecărui tip de notificare (aceleași valori ca în baza de date).
const TYPE_LABELS = {
  NEW_REQUEST: 'Cerere nouă',
  APPROVED: RESERVATION_STATUS.APPROVED,
  REJECTED: RESERVATION_STATUS.REJECTED,
  CANCELLED: RESERVATION_STATUS.CANCELLED,
  REMINDER: 'Reamintire',
};

// „acum 5 min”, „acum 3 h”, „ieri”, altfel data („5 dec.”).
function timeAgo(date) {
  const minutes = Math.floor((Date.now() - date) / 60000);
  if (minutes < 1) return 'acum';
  if (minutes < 60) return `acum ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `acum ${hours} h`;
  if (hours < 48) return 'ieri';
  return formatDate(date);
}

// Lista de notificări, folosită de clopoțel și de panoul din „Rezervările
// mele”, cu stările de încărcare și eroare. Un click pe o notificare
// necitită o marchează ca citită.
export default function NotificationList({
  items,
  loaded,
  error,
  onRetry,
  onRead,
}) {
  if (error && !items.length) {
    return (
      <p className="muted notif-empty">
        Nu am putut încărca notificările.{' '}
        <button type="button" className="link" onClick={onRetry}>
          Încearcă din nou
        </button>
      </p>
    );
  }
  if (!loaded) return <p className="muted notif-empty">Se încarcă…</p>;
  if (!items.length) {
    return <p className="muted notif-empty">Nu ai nicio notificare.</p>;
  }
  return (
    <ul className="notif-list">
      {items.map((n) => {
        const body = (
          <>
            <span className={`notif-dot notif-${n.type}`} aria-hidden="true" />
            <span className="notif-body">
              <span className="notif-meta">
                <strong>{TYPE_LABELS[n.type] || n.type}</strong>
                <time dateTime={n.sentAt.toISOString()}>
                  {timeAgo(n.sentAt)}
                </time>
              </span>
              <span className="notif-text">{n.message}</span>
            </span>
          </>
        );
        // Doar o notificare necitită e un buton (click = marchează citită).
        return (
          <li key={n.id}>
            {n.read ? (
              <div className="notif-item">{body}</div>
            ) : (
              <button
                type="button"
                className="notif-item unread"
                onClick={() => onRead(n.id)}
              >
                <span className="sr-only">Necitită. </span>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
