import {useCallback, useEffect, useRef, useState} from 'react';
import {unavailabilityApi} from '../api/unavailability.js';
import {periodRangeText} from '../availability.js';
import {UNAVAILABILITY_LABELS, unavailabilityLabel} from '../constants.js';
import {
  formatDay,
  formatInterval,
  formatTime,
  reservationsLabel,
} from '../reservationStatus.js';
import {isoDay} from '../reserveRules.js';
import Field from './Field.jsx';
import Modal from './Modal.jsx';

const SAVING = 'saving';
// Câte rezervări afectate se arată în listă înainte de „și încă …”.
const PREVIEW_SHOWN = 5;

// O rezervare afectată, pe scurt: „Ana Popescu · Lun, 8 dec., 10:00 – 11:00”;
// pe mai multe zile: „… · Lun, 8 dec., 10:00 – Mie, 10 dec., 10:00”.
function affectedText(r) {
  const start = new Date(r.start_time);
  const end = new Date(r.end_time);
  const when =
    formatDay(start) === formatDay(end)
      ? `${formatDay(start)}, ${formatInterval(start, end)}`
      : `${formatDay(start)}, ${formatTime(start)} – ${formatDay(end)}, ${formatTime(end)}`;
  return `${r.researcher_name} · ${when}`;
}

// Lista rezervărilor afectate (cel mult `max`, apoi „și încă …”).
function AffectedList({items, max = items.length}) {
  return (
    <>
      <ul className="unav-affected">
        {items.slice(0, max).map((r) => (
          <li key={r.reservation_id}>{affectedText(r)}</li>
        ))}
      </ul>
      {items.length > max && <small>și încă {items.length - max}</small>}
    </>
  );
}

function cancelledText(n) {
  if (n === 0) return '';
  const what =
    n === 1
      ? 'A fost anulată o rezervare'
      : `Au fost anulate ${reservationsLabel(n)}`;
  return ` ${what}, iar cercetătorii au fost notificați.`;
}

// KAN-8: fereastră pentru perioadele de indisponibilitate temporară.
export default function UnavailabilityModal({
  resource,
  onClose,
  onChanged,
  notify,
  onRoleDenied,
}) {
  const today = isoDay(new Date());
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [type, setType] = useState('IN_REVIEW');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState({});
  // null, SAVING sau id-ul perioadei care se încheie / anulează.
  const [pending, setPending] = useState(null);
  // Rezervările din intervalul ales: null (nimic de verificat) sau
  // {status: 'loading' | 'ready' | 'error', toCancel, ongoing}.
  const [preview, setPreview] = useState(null);
  // Intervalul tocmai salvat: nu-l mai semnalăm ca suprapunere cu perioada
  // lui până nu se schimbă datele.
  const [savedRange, setSavedRange] = useState(null);
  const [previewKey, setPreviewKey] = useState(0);
  // Rezervările deja începute, raportate după ultima salvare.
  const [ongoingSaved, setOngoingSaved] = useState([]);

  // Fereastra se poate închide din afară (ex. rolul de admin s-a pierdut);
  // după asta nu mai afișăm mesaje și nu mai reîncărcăm nimic.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadPeriods = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const rows = await unavailabilityApi.list(resource.id);
      if (mounted.current) setPeriods(rows);
    } catch (e) {
      if (!mounted.current) return;
      setLoadError(`Nu am putut încărca perioadele (${e.message}).`);
      if (e.status === 403) onRoleDenied?.();
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [resource.id, onRoleDenied]);

  useEffect(() => {
    loadPeriods();
  }, [loadPeriods]);

  // Înainte de salvare: ce rezervări s-ar anula în intervalul ales.
  // O perioadă care se suprapune cu alta existentă va fi refuzată (409),
  // așa că nu arătăm rezervări de anulat pentru ea.
  // Până se încarcă perioadele existente nu știm dacă intervalul se
  // suprapune cu una, așa că nici nu verificăm rezervările.
  const periodsKnown = !loading && !loadError;
  const ordered = Boolean(startDate && endDate && endDate >= startDate);
  const clash =
    ordered &&
    periods.find((p) => p.start_date <= endDate && startDate <= p.end_date);
  const validRange = periodsKnown && ordered && startDate >= today && !clash;
  useEffect(() => {
    if (!validRange) {
      setPreview(null);
      return undefined;
    }
    let current = true;
    // Până vine răspunsul nu arătăm lista intervalului vechi.
    setPreview({status: 'loading', toCancel: [], ongoing: []});
    unavailabilityApi
      .affected(resource.id, startDate, endDate)
      .then((res) => {
        if (current && mounted.current) {
          setPreview({
            status: 'ready',
            toCancel: res.to_cancel,
            ongoing: res.ongoing,
          });
        }
      })
      .catch((e) => {
        if (!current || !mounted.current) return;
        setPreview({status: 'error', toCancel: [], ongoing: []});
        if (e.status === 403) onRoleDenied?.();
      });
    return () => {
      current = false;
    };
  }, [resource.id, startDate, endDate, validRange, previewKey, onRoleDenied]);

  const busy = pending !== null;
  const saving = pending === SAVING;
  const handleClose = () => {
    if (!busy) onClose();
  };

  // Rulează o modificare (adăugare / încheiere) și reîncarcă lista și
  // catalogul. `apply` primește răspunsul și întoarce mesajul de succes.
  async function mutate(request, apply, what) {
    setPending(what);
    try {
      const res = await request();
      if (!mounted.current) return;
      notify(apply(res));
      await Promise.all([loadPeriods(), onChanged()]);
    } catch (err) {
      if (!mounted.current) return;
      notify(err.message, 'error');
      if (err.status === 403) onRoleDenied?.();
    } finally {
      if (mounted.current) setPending(null);
    }
  }

  function handleStartChange(value) {
    setStartDate(value);
    if (value && endDate && endDate < value) setEndDate(value);
  }

  function validate() {
    const e = {};
    if (!startDate) e.startDate = 'Alege data de început.';
    else if (startDate < today) {
      e.startDate = 'Perioada nu poate începe în trecut.';
    }
    if (!endDate) e.endDate = 'Alege data de sfârșit.';
    else if (startDate && endDate < startDate) {
      e.endDate = 'Data de sfârșit trebuie să fie după data de început.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setOngoingSaved([]);
    mutate(
      () =>
        unavailabilityApi.create(resource.id, {
          type,
          start_date: startDate,
          end_date: endDate,
          details: details.trim() || null,
        }),
      (res) => {
        setOngoingSaved(res?.ongoing_reservations || []);
        setSavedRange(`${startDate}|${endDate}`);
        setDetails('');
        setErrors({});
        const cancelled = res?.cancelled_reservations?.length || 0;
        return `Resursa a fost marcată indisponibilă.${cancelledText(cancelled)}`;
      },
      SAVING,
    );
  }

  function handleRemove(period) {
    const started = period.start_date <= today;
    mutate(
      () => unavailabilityApi.remove(resource.id, period.period_id),
      () => {
        setOngoingSaved([]);
        setPreviewKey((k) => k + 1);
        return started
          ? 'Perioada a fost încheiată.'
          : 'Perioada a fost anulată.';
      },
      period.period_id,
    );
  }

  function removeLabel(p) {
    if (pending === p.period_id) return 'Se procesează…';
    return p.start_date <= today ? 'Încheie acum' : 'Anulează';
  }

  const previewStatus = validRange ? preview?.status : null;
  const toCancel = (previewStatus === 'ready' && preview.toCancel) || [];
  const ongoing = (previewStatus === 'ready' && preview.ongoing) || [];
  // Suprapunerea cu perioada tocmai salvată nu e o eroare a utilizatorului.
  const showClash = clash && savedRange !== `${startDate}|${endDate}`;
  // Nu salvăm până nu știm ce rezervări se anulează, nici un interval care
  // se suprapune cu altă perioadă (backend-ul l-ar refuza cu 409).
  const cannotSubmit =
    busy ||
    !periodsKnown ||
    Boolean(clash) ||
    previewStatus === 'loading' ||
    previewStatus === 'error';
  let submitLabel = 'Marchează indisponibil';
  if (saving) submitLabel = 'Se salvează…';
  else if (previewStatus === 'loading')
    submitLabel = 'Se verifică rezervările…';
  else if (toCancel.length) {
    submitLabel = `Marchează indisponibil și anulează ${toCancel.length}`;
  }

  let list;
  if (loadError) {
    list = (
      <p className="banner banner-error" role="alert">
        {loadError}{' '}
        <button type="button" className="link" onClick={loadPeriods}>
          Încearcă din nou
        </button>
      </p>
    );
  } else if (loading) {
    list = <p className="muted">Se încarcă…</p>;
  } else if (periods.length === 0) {
    list = <p className="muted">Nicio perioadă programată.</p>;
  } else {
    list = (
      <ul className="unav-list">
        {periods.map((p) => (
          <li key={p.period_id} className="unav-item">
            <div>
              <strong>
                {unavailabilityLabel(p.type)} · {periodRangeText(p)}
              </strong>
              {p.details && <small className="muted">{p.details}</small>}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={busy}
              onClick={() => handleRemove(p)}
            >
              {removeLabel(p)}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Modal title={`Indisponibilitate – ${resource.name}`} onClose={handleClose}>
      <div className="unav-section">
        <h3 className="unav-heading">Perioade active și viitoare</h3>
        {list}
        {ongoingSaved.length > 0 && (
          <div className="banner banner-warn" role="status">
            {ongoingSaved.length === 1
              ? 'O rezervare era deja în desfășurare și nu a fost anulată'
              : `${reservationsLabel(ongoingSaved.length)} erau deja în desfășurare și nu au fost anulate`}
            ; anunță cercetătorii direct:
            <AffectedList items={ongoingSaved} />
          </div>
        )}
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <h3 className="unav-heading">Adaugă o perioadă</h3>

        <Field label="Tip">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={busy}
          >
            {Object.entries(UNAVAILABILITY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <div className="form-row">
          <Field label="De la" error={errors.startDate}>
            <input
              type="date"
              value={startDate}
              min={today}
              disabled={busy}
              onChange={(e) => handleStartChange(e.target.value)}
            />
          </Field>
          <Field label="Până la" error={errors.endDate}>
            <input
              type="date"
              value={endDate}
              min={startDate || today}
              disabled={busy}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Detalii">
          <input
            value={details}
            maxLength={200}
            disabled={busy}
            placeholder="ex. ecran spart, calibrare anuală"
            onChange={(e) => setDetails(e.target.value)}
          />
        </Field>

        {showClash && (
          <p className="banner banner-warn" role="status">
            Intervalul se suprapune cu perioada{' '}
            {unavailabilityLabel(clash.type)} ({periodRangeText(clash)}); alege
            alte zile.
          </p>
        )}
        {previewStatus === 'error' && (
          <p className="banner banner-error" role="alert">
            Nu am putut verifica ce rezervări se vor anula.{' '}
            <button
              type="button"
              className="link"
              onClick={() => setPreviewKey((k) => k + 1)}
            >
              Încearcă din nou
            </button>
          </p>
        )}
        {toCancel.length > 0 && (
          <div className="banner banner-warn" role="status">
            <strong>
              La salvare se{' '}
              {toCancel.length === 1
                ? 'anulează o rezervare'
                : `anulează ${reservationsLabel(toCancel.length)}`}
            </strong>
            ; cercetătorii primesc o notificare.
            <AffectedList items={toCancel} max={PREVIEW_SHOWN} />
          </div>
        )}
        {ongoing.length > 0 && (
          <p className="banner banner-warn" role="status">
            {ongoing.length === 1
              ? 'O rezervare din interval este deja în desfășurare'
              : `${reservationsLabel(ongoing.length)} din interval sunt deja în desfășurare`}{' '}
            și nu se anulează automat.
          </p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={handleClose}
          >
            Închide
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={cannotSubmit}
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
