import {useCallback, useEffect, useState} from 'react';
import {getCurrentUser, refreshUser} from './auth.js';
import {clearSession} from './session.js';
import App from './App.jsx';
import LoginPage from './pages/LoginPage.jsx';

// Token-ul din linkul de resetare a parolei (#reset-password?token=...).
function resetTokenFromHash() {
  const match = window.location.hash.match(/^#reset-password\?token=(\w+)/);
  return match ? match[1] : null;
}

// Arată pagina de Login până când utilizatorul se autentifică,
// apoi aplicația propriu-zisă. Linkul de resetare a parolei deschide
// mereu pagina de Login, chiar dacă cineva e deja logat în browser.
export default function AuthGate() {
  const [user, setUser] = useState(getCurrentUser);
  const [resetToken, setResetToken] = useState(resetTokenFromHash);
  const loggedIn = Boolean(user);

  // KAN-20: recitim contul de la backend, ca rolul (și deci meniul
  // Administrare) să fie cel actual.
  const refresh = useCallback(() => {
    refreshUser()
      .then((fresh) => setUser(fresh))
      .catch((err) => {
        // Token expirat sau cont șters: înapoi la Login. (request() nu face
        // asta singur pentru adresele /auth/...)
        if (err.status === 401) {
          clearSession();
          setUser(null);
        }
        // Altfel (ex. backend oprit) păstrăm datele salvate.
      });
  }, []);

  // La pornire și de fiecare dată când utilizatorul revine în fereastră
  // (ex. un administrator i-a schimbat rolul între timp).
  useEffect(() => {
    if (!loggedIn) return undefined;
    refresh();
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [loggedIn, refresh]);

  // Sincronizare între tab-uri când sesiunea se schimbă sau se șterge.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== 'rrm-user' && e.key !== null) return;
      // Un tab logat fără „Ține-mă minte” are sesiunea lui (sessionStorage)
      // și nu urmează login-urile din alte tab-uri.
      if (
        e.storageArea === localStorage &&
        sessionStorage.getItem('rrm-user')
      ) {
        return;
      }
      setUser(getCurrentUser());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Linkul de resetare poate fi deschis și în tab-ul în care rulează deja
  // aplicația (se schimbă doar #...), fără reîncărcarea paginii.
  useEffect(() => {
    const onHash = () => {
      const token = resetTokenFromHash();
      if (token) setResetToken(token);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function finishReset() {
    window.history.replaceState(null, '', window.location.pathname);
    setResetToken(null);
  }

  if (resetToken || !user) {
    return (
      <LoginPage
        onLogin={setUser}
        resetToken={resetToken}
        onResetDone={finishReset}
      />
    );
  }
  return <App key={user.id || user.email} user={user} onRoleDenied={refresh} />;
}
