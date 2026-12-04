import {
  formatDay,
  formatInterval,
  RESERVATION_STATUS,
} from '../reservationStatus.js';
import {reservationsOn} from '../calendarUtils.js';
import {Icon} from './Icons.jsx';

// Panoul din dreapta: rezervările zilei alese în calendar.
export default function DayPanel({day, items, onOpen, onNew}) {
  const list = reservationsOn(items, day);
  return (
    <aside className="cal-panel panel" aria-label="Ziua aleasă">
      <h2>{formatDay(day)}</h2>
      {list.length === 0 ? (
        <p className="muted">Nicio rezervare în această zi.</p>
      ) : (
        <ul className="cal-panel-list">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => onOpen(r)}>
                <span className={`cal-dot rs-${r.shownStatus}`} />
                <span>
                  <strong>{r.resourceName}</strong>
                  <small className="muted">
                    {formatInterval(r.start, r.end)} ·{' '}
                    {RESERVATION_STATUS[r.shownStatus]}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* Orarul e per resursă (backend: checkSchedule), deci și în
          weekend se poate rezerva o resursă fără orar. */}
      <button className="btn btn-outline" onClick={onNew}>
        <Icon name="plus" size={14} />
        Rezervare nouă
      </button>
    </aside>
  );
}
