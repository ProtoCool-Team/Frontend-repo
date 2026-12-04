import {
  WEEKDAYS,
  monthGrid,
  reservationsOn,
  sameDay,
} from '../calendarUtils.js';
import {formatTime} from '../reservationStatus.js';

const MAX_CHIPS = 3; // câte rezervări încap într-o zi; restul „+N”

// Vederea pe lună: 6 săptămâni × 7 zile, cu rezervările în fiecare zi.
export default function MonthView({anchor, items, selected, onSelect, onOpen}) {
  const today = new Date();
  return (
    <div className="cal-month" role="grid" aria-label="Calendar lunar">
      {WEEKDAYS.map((d) => (
        <div key={d} className="cal-weekday" role="columnheader">
          {d}
        </div>
      ))}
      {monthGrid(anchor).map((day) => {
        const list = reservationsOn(items, day);
        const classes = [
          'cal-day',
          day.getMonth() !== anchor.getMonth() && 'other-month',
          [0, 6].includes(day.getDay()) && 'weekend',
          sameDay(day, today) && 'today',
          selected && sameDay(day, selected) && 'selected',
        ];
        return (
          <div
            key={+day}
            role="gridcell"
            className={classes.filter(Boolean).join(' ')}
          >
            <button
              className="cal-day-num"
              aria-label={day.toLocaleDateString('ro-RO')}
              onClick={() => onSelect(day)}
            >
              {day.getDate()}
            </button>
            {list.slice(0, MAX_CHIPS).map((r) => (
              <button
                key={r.id}
                className={`cal-chip rs-${r.shownStatus}`}
                title={`${r.resourceName} · ${formatTime(r.start)}`}
                onClick={() => onOpen(r)}
              >
                <b>{formatTime(r.start)}</b> {r.resourceName}
              </button>
            ))}
            {list.length > MAX_CHIPS && (
              <button className="cal-more" onClick={() => onSelect(day)}>
                +{list.length - MAX_CHIPS} rezervări
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
