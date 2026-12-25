// Funcții mici folosite în mai multe componente.

/**
 * Adaugă valoarea în listă dacă lipsește sau o scoate dacă există deja.
 * Folosită la căsuțele de filtrare (status, categorie).
 * @param {Array} list Lista curentă (nu e modificată).
 * @param {*} value Valoarea bifată sau debifată.
 * @return {Array} O listă nouă.
 */
export function toggle(list, value) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

/**
 * Un număr cu substantivul la forma corectă în română:
 * „1 oră”, „2 ore”, „20 de ore”.
 * @param {number} n Numărul.
 * @param {string} one Forma de singular („oră”).
 * @param {string} many Forma de plural („ore”).
 * @return {string} Textul complet.
 */
export function countLabel(n, one, many) {
  if (n === 1) return `1 ${one}`;
  const mod = n % 100;
  return n >= 20 && (mod === 0 || mod >= 20)
    ? `${n} de ${many}`
    : `${n} ${many}`;
}
