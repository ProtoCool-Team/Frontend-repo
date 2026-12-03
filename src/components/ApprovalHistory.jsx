import {
  RESERVATION_STATUS,
  formatDay,
  formatInterval,
} from '../reservationStatus.js';

// Tabelul „Decizii recente” de sub cererile de aprobare.
export default function ApprovalHistory({items}) {
  return (
    <section className="rs-section">
      <div className="rs-section-head">
        <h2>Decizii recente</h2>
        <span className="muted">ultimele {items.length}</span>
      </div>
      <div className="panel table-wrap">
        {items.length === 0 ? (
          <p className="empty">Nu s-a luat încă nicio decizie.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Resursă</th>
                <th>Cercetător</th>
                <th>Interval</th>
                <th>Decizie</th>
                <th>Motiv</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong className="cell-strong">{r.resourceName}</strong>
                  </td>
                  <td>{r.researcherName}</td>
                  <td>
                    {formatDay(r.start)} · {formatInterval(r.start, r.end)}
                  </td>
                  <td>
                    <span className={`rs-pill rs-${r.status}`}>
                      {RESERVATION_STATUS[r.status]}
                    </span>
                    {r.administratorName && (
                      <small className="muted">de {r.administratorName}</small>
                    )}
                  </td>
                  <td className="muted">{r.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
