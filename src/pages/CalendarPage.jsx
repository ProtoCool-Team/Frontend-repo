import {useCallback, useEffect, useMemo, useState} from 'react';
import {reservationsApi} from '../api/reservations.js';
import DayPanel from '../components/DayPanel.jsx';
import {Icon} from '../components/Icons.jsx';
import MonthView from '../components/MonthView.jsx';
import ReservationDetails from '../components/ReservationDetails.jsx';
import WeekView from '../components/WeekView.jsx';
import {dayInPeriod, periodTitle, shift, startOfDay} from '../calendarUtils.js';
import {withShownStatus} from '../reservationFilters.js';
import {RESERVATION_STATUS} from '../reservationStatus.js';
import '../reservation-card.css';
import '../reservations.css';
import '../calendar.css';

// Statusurile din legendă (cele anulate nu apar în calendar).
const LEGEND = ['ACTIVE', 'APPROVED', 'PENDING', 'COMPLETED', 'REJECTED'];

// Pagina „Calendar” (KAN-34): rezervările mele pe lună sau pe săptămână.
export default function CalendarPage({onNavigate, notify}) {
  const [raw, setRaw] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('month'); // 'month' | 'week'
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [details, setDetails] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRaw(await reservationsApi.getMine());
    } catch (e) {
      notify(`Nu am putut încărca rezervările (${e.message}).`, 'error');
    } finally {
      setLoading(false);
    }
    // notify lipsește intenționat: e o funcție nouă la fiecare randare.
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Rezervările anulate nu ocupă nimic, deci nu le desenăm.
  const items = useMemo(
    () => withShownStatus(raw).filter((r) => r.shownStatus !== 'CANCELLED'),
    [raw],
  );

  // Săgețile mută și ziua din panoul din dreapta în perioada afișată.
  function move(step) {
    const next = shift(view, anchor, step);
    setAnchor(next);
    setSelected(dayInPeriod(view, next));
  }

  function goToday() {
    const today = startOfDay(new Date());
    setAnchor(today);
    setSelected(today);
  }

  return (
    <main className="page">
      <p className="crumbs">
        Acasă / <strong>Calendar</strong>
      </p>
      <div className="page-head">
        <div>
          <h1>Calendarul meu</h1>
          <p className="subtitle">Rezervările tale, pe lună sau pe săptămână</p>
        </div>
        <div className="rs-head-actions">
          <div className="rs-view-toggle" role="group" aria-label="Vizualizare">
            <button onClick={() => onNavigate('reservations')}>Listă</button>
            <button className="active" aria-pressed="true">
              Calendar
            </button>
          </div>
        </div>
      </div>

      <div className="cal-layout">
        <section className="panel cal-main" aria-busy={loading}>
          <div className="cal-toolbar">
            <button className="btn btn-outline btn-sm" onClick={goToday}>
              Azi
            </button>
            <button
              className="btn btn-outline btn-sm"
              aria-label="Perioada anterioară"
              onClick={() => move(-1)}
            >
              <Icon name="left" size={16} />
            </button>
            <button
              className="btn btn-outline btn-sm"
              aria-label="Perioada următoare"
              onClick={() => move(1)}
            >
              <Icon name="right" size={16} />
            </button>
            <h2>{periodTitle(view, anchor)}</h2>
            {loading && <span className="muted">Se încarcă…</span>}
            <div className="rs-view-toggle cal-switch" role="group">
              {[
                ['month', 'Lună'],
                ['week', 'Săptămână'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={view === key ? 'active' : ''}
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="cal-legend">
            {LEGEND.map((s) => (
              <span key={s}>
                <i className={`cal-dot rs-${s}`} /> {RESERVATION_STATUS[s]}
              </span>
            ))}
          </div>

          {view === 'month' ? (
            <MonthView
              anchor={anchor}
              items={items}
              selected={selected}
              onSelect={setSelected}
              onOpen={setDetails}
            />
          ) : (
            <WeekView
              anchor={anchor}
              items={items}
              onSelect={setSelected}
              onOpen={setDetails}
            />
          )}
        </section>

        <DayPanel
          day={selected}
          items={items}
          onOpen={setDetails}
          onNew={() => onNavigate('reserve')}
        />
      </div>

      {details && (
        <ReservationDetails
          reservation={details}
          onClose={() => setDetails(null)}
        />
      )}
    </main>
  );
}
