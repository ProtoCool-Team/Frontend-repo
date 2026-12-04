import {Icon} from './Icons.jsx';
import {formatDay, formatInterval} from '../reservationStatus.js';

// Un rând din tabelul „Cereri de aprobare”.
export default function ApprovalRequestRow({
  request: r,
  busy,
  onApprove,
  onReject,
}) {
  return (
    <tr>
      <td>
        <div className="cell-res">
          <span className={`res-icon cover-${r.category}`}>
            <Icon name={r.category} size={18} />
          </span>
          <div>
            <strong>{r.resourceName}</strong>
            <small className="muted">
              Sala {r.room} · {r.building}
            </small>
          </div>
        </div>
      </td>
      <td>
        <strong className="cell-strong">{r.researcherName}</strong>
        <small className="muted">{r.researcherEmail}</small>
      </td>
      <td>
        <strong className="cell-strong">{formatDay(r.start)}</strong>
        <small className="muted">{formatInterval(r.start, r.end)}</small>
      </td>
      <td className="muted">{r.purpose || '—'}</td>
      <td>
        <div className="row-actions">
          <button
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => onApprove(r)}
          >
            Aprobă
          </button>
          <button
            className="btn btn-outline-danger btn-sm"
            disabled={busy}
            onClick={() => onReject(r)}
          >
            Respinge
          </button>
        </div>
      </td>
    </tr>
  );
}
