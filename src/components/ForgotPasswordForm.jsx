import {useState} from 'react';
import {requestPasswordReset} from '../api/passwordReset.js';
import {Icon} from './Icons.jsx';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Cardul „Ai uitat parola?”: utilizatorul își scrie emailul și primește
// un link pentru parola nouă.
export default function ForgotPasswordForm({onBack}) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) {
      setError('Adresa de email nu este validă.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      setSent(await requestPasswordReset(email.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="login-card" aria-labelledby="forgot-title">
      <div className="login-card-head">
        <span className="login-lock">
          <Icon name="mail" size={22} />
        </span>
        <div>
          <h2 id="forgot-title">Ai uitat parola?</h2>
          <p>Îți trimitem pe email un link pentru o parolă nouă</p>
        </div>
      </div>

      {sent ? (
        <p className="login-success" role="status">
          {sent}
        </p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <label className="login-field">
            <span>Email universitar</span>
            <span className="login-input">
              <Icon name="mail" size={18} />
              <input
                type="email"
                autoComplete="email"
                placeholder="nume.prenume@universitate.ro"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error)}
              />
            </span>
            {error && <small className="field-error">{error}</small>}
          </label>
          <button type="submit" className="login-submit" disabled={busy}>
            {busy ? 'Se trimite…' : 'Trimite linkul'}
            {!busy && <Icon name="arrowRight" size={18} />}
          </button>
        </form>
      )}

      <p className="login-signup">
        Ți-ai amintit parola?{' '}
        <button type="button" className="link" onClick={onBack}>
          Înapoi la autentificare
        </button>
      </p>
    </section>
  );
}
