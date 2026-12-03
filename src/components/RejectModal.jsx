import {useState} from 'react';
import Field from './Field.jsx';
import Modal from './Modal.jsx';
import {formatDay, formatInterval} from '../reservationStatus.js';

const MIN_REASON = 3;
const MAX_REASON = 500;

// Fereastra „Respinge cererea”: motivul e obligatoriu și ajunge la
// cercetător (notificare + „Rezervările mele”).
export default function RejectModal({request: r, onConfirm, onClose}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const text = reason.trim();
    if (text.length < MIN_REASON) {
      setError('Scrie motivul respingerii.');
      return;
    }
    setBusy(true);
    const ok = await onConfirm(text);
    if (!ok) setBusy(false);
  }

  return (
    <Modal title="Respinge cererea" onClose={() => !busy && onClose()}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <p className="muted">
          Cererea lui <strong>{r.researcherName}</strong> pentru{' '}
          <strong>{r.resourceName}</strong>, {formatDay(r.start)},{' '}
          {formatInterval(r.start, r.end)}.
        </p>
        <Field label="Motivul respingerii" error={error}>
          <textarea
            rows={3}
            maxLength={MAX_REASON}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError('');
            }}
            placeholder="ex. Resursa este rezervată pentru mentenanță"
            aria-invalid={Boolean(error)}
          />
        </Field>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={busy}
          >
            Renunță
          </button>
          <button type="submit" className="btn btn-danger" disabled={busy}>
            {busy ? 'Se respinge…' : 'Respinge cererea'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
