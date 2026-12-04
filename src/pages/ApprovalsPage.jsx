import {useCallback, useEffect, useState} from 'react';
import {approvalsApi} from '../api/approvals.js';
import AdminTabs from '../components/AdminTabs.jsx';
import ApprovalHistory from '../components/ApprovalHistory.jsx';
import ApprovalRequestRow from '../components/ApprovalRequestRow.jsx';
import RejectModal from '../components/RejectModal.jsx';
import '../reservations.css';
import '../reservation-card.css';

const SCOPES = [
  ['mine', 'Resursele mele'],
  ['all', 'Toate resursele'],
];

// Administrare → Cereri de aprobare: rezervările „În așteptare”, cu
// butoanele Aprobă / Respinge, și ultimele decizii luate.
export default function ApprovalsPage({onNavigate, notify, onRoleDenied}) {
  const [scope, setScope] = useState('mine');
  const [pending, setPending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [p, r] = await Promise.all([
        approvalsApi.getPending(scope),
        approvalsApi.getRecent(),
      ]);
      setPending(p);
      setRecent(r);
    } catch (e) {
      setError(`Nu am putut încărca cererile (${e.message}).`);
      if (e.status === 403) onRoleDenied?.();
    } finally {
      setLoading(false);
    }
  }, [scope, onRoleDenied]);

  useEffect(() => {
    load();
  }, [load]);

  // Rulează decizia; la eroare (ex. cerere deja tratată) reîncarcă lista.
  async function decide(r, action, message) {
    setBusyId(r.id);
    try {
      await action();
      notify(message);
      load();
      return true;
    } catch (e) {
      notify(e.message, 'error');
      if (e.status === 403) onRoleDenied?.();
      if (e.status === 409) load();
      return false;
    } finally {
      setBusyId(null);
    }
  }

  const approve = (r) =>
    decide(
      r,
      () => approvalsApi.approve(r.id),
      `Rezervarea lui ${r.researcherName} a fost aprobată.`,
    );

  async function reject(reason) {
    const r = rejecting;
    const ok = await decide(
      r,
      () => approvalsApi.reject(r.id, reason),
      `Rezervarea lui ${r.researcherName} a fost respinsă.`,
    );
    if (ok) setRejecting(null);
    return ok;
  }

  return (
    <main className="page">
      <p className="crumbs">
        Acasă / Administrare / <strong>Cereri de aprobare</strong>
      </p>
      <AdminTabs page="approvals" onNavigate={onNavigate} />
      <div className="page-head">
        <div>
          <h1>Cereri de aprobare</h1>
          <p className="subtitle">
            {pending.length} în așteptare · cercetătorul primește o notificare
            cu decizia
          </p>
        </div>
      </div>

      <div className="rs-tabs">
        <div className="chips" role="tablist" aria-label="Resurse">
          {SCOPES.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={scope === key}
              className={scope === key ? 'chip active' : 'chip'}
              onClick={() => setScope(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="banner banner-error" role="alert">
          {error}{' '}
          <button className="link" onClick={load}>
            Încearcă din nou
          </button>
        </p>
      )}

      <section className="rs-section">
        <div className="panel table-wrap">
          {loading ? (
            <p className="empty">Se încarcă cererile…</p>
          ) : pending.length === 0 ? (
            <p className="empty">Nicio cerere în așteptare.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Resursă</th>
                  <th>Cercetător</th>
                  <th>Data și ora</th>
                  <th>Scop</th>
                  <th>Acțiuni</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((r) => (
                  <ApprovalRequestRow
                    key={r.id}
                    request={r}
                    busy={busyId === r.id}
                    onApprove={approve}
                    onReject={setRejecting}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {!loading && <ApprovalHistory items={recent} />}

      {rejecting && (
        <RejectModal
          request={rejecting}
          onConfirm={reject}
          onClose={() => setRejecting(null)}
        />
      )}
    </main>
  );
}
