// „Ai uitat parola?”: cererea linkului pe email și setarea parolei noi.
// Cu VITE_USE_MOCK=true (fără backend), răspunsurile sunt simulate.
import {request} from './resources.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const wait = (value) =>
  new Promise((resolve) => setTimeout(() => resolve(value), 400));

/**
 * Cere backend-ului să trimită linkul de resetare pe email.
 * Răspunsul e același și pentru un email care nu are cont.
 * @param {string} email Emailul contului.
 * @return {Promise<string>} Mesajul de afișat.
 */
export async function requestPasswordReset(email) {
  if (USE_MOCK) {
    return wait(
      'Dacă există un cont cu acest email, vei primi în câteva minute ' +
        'un link pentru a-ți seta o parolă nouă.',
    );
  }
  const {message} = await request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({email}),
  });
  return message;
}

/**
 * Setează parola nouă cu token-ul din link.
 * @param {string} token Token-ul din linkul primit pe email.
 * @param {string} password Parola nouă.
 * @return {Promise<string>} Mesajul de confirmare.
 * @throws {Error} Dacă linkul a expirat sau parola nu e acceptată.
 */
export async function resetPassword(token, password) {
  if (USE_MOCK) {
    return wait('Parola a fost schimbată. Te poți autentifica.');
  }
  const {message} = await request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({token, password}),
  });
  return message;
}
