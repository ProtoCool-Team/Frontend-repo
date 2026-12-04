import {
  blockPosition,
  hourRange,
  reservationsOn,
  sameDay,
  weekDays,
} from '../calendarUtils.js';
import {formatInterval} from '../reservationStatus.js';

// Vederea pe săptămână: o coloană pe zi, orele pe verticală (08–20 sau
// mai multe, dacă e nevoie), fiecare rezervare un bloc așezat după ora
// de început și de sfârșit.
export default function WeekView({anchor, items, onSelect, onOpen}) {
  const today = new Date();
  const days = weekDays(anchor);
  const range = hourRange(items, days);
  const hours = Array.from(
    {length: range.to - range.from},
    (_, i) => range.from + i,
  );
  return (
    <div className="cal-week">
      <div className="cal-week-head">
        <span />
        {days.map((d) => (
          <button
            key={+d}
            className={sameDay(d, today) ? 'cal-wd today' : 'cal-wd'}
            onClick={() => onSelect(d)}
          >
            <small>{d.toLocaleDateString('ro-RO', {weekday: 'short'})}</small>
            <strong>{d.getDate()}</strong>
          </button>
        ))}
      </div>
      <div className="cal-week-body" style={{'--hours': hours.length}}>
        <div className="cal-hours">
          {hours.map((h) => (
            <span key={h}>{String(h).padStart(2, '0')}:00</span>
          ))}
        </div>
        {days.map((d) => (
          <div
            key={+d}
            className={
              [0, 6].includes(d.getDay()) ? 'cal-col weekend' : 'cal-col'
            }
          >
            {reservationsOn(items, d).map((r) => (
              <button
                key={r.id}
                className={`cal-block rs-${r.shownStatus}`}
                style={blockPosition(r, d, range)}
                onClick={() => onOpen(r)}
              >
                <strong>{r.resourceName}</strong>
                <small>{formatInterval(r.start, r.end)}</small>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
