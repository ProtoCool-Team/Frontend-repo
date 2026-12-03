import {useState} from 'react';
import {resetPassword} from '../api/passwordReset.js';
import {Icon} from './Icons.jsx';

const MIN_PASSWORD = 8;

// Aceeași regulă ca în backend (src/password-rules.js).
function passwordError(password) {
  if (
    password.length < MIN_PASSWORD ||
    !/[A-Za-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    return `Minimum ${MIN_PASSWORD} caractere, cu litere și cifre.`;
  }
  return '';
}

// Cardul „Parolă nouă”, deschis din linkul primit pe email
// (#reset-password?token=...).
export default function ResetPasswordForm({token, onDone, onForgot}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    const weak = passwordError(password);
    if (weak) found.password = weak;
    if (confirm !== password) found.confirm = 'Parolele nu coincid.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      onDone(await resetPassword(token, password));
    } catch (err) {
      setErrors({form: err.message, ...(err.fieldErrors || {})});
      setBusy(false);
    }
  }

  return (
    <section className="login-card" aria-labelledby="reset-title">
      <div className="login-card-head">
        <span className="login-lock">
          <Icon name="lock" size={22} />
        </span>
        <div>
          <h2 id="reset-title">Parolă nouă</h2>
          <p>Alege parola nouă pentru contul tău RRM</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label className="login-field">
          <span>Parola nouă</span>
          <span className="login-input">
            <Icon name="lock" size={18} />
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
            />
          </span>
          {errors.password && (
            <small className="field-error">{errors.password}</small>
          )}
        </label>
        <label className="login-field">
          <span>Confirmă parola</span>
          <span className="login-input">
            <Icon name="lock" size={18} />
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={Boolean(errors.confirm)}
            />
          </span>
          {errors.confirm && (
            <small className="field-error">{errors.confirm}</small>
          )}
        </label>

        {errors.form && (
          <p className="login-error" role="alert">
            {errors.form}
          </p>
        )}
        <button type="submit" className="login-submit" disabled={busy}>
          {busy ? 'Se salvează…' : 'Salvează parola'}
          {!busy && <Icon name="arrowRight" size={18} />}
        </button>
      </form>

      <p className="login-signup">
        Linkul nu mai merge?{' '}
        <button type="button" className="link" onClick={onForgot}>
          Cere un link nou
        </button>
      </p>
    </section>
  );
}
