// Calcule de dată pentru pagina „Calendar” (KAN-34).
// Săptămâna începe luni, ca în calendarele din România.

export const WEEKDAYS = ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'];
export const CAL_START = 8; // prima oră afișată implicit pe săptămână
export const CAL_END = 20; // ultima oră afișată implicit

export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export const sameDay = (a, b) => a.toDateString() === b.toDateString();

// Lunea săptămânii în care se află ziua dată.
export function startOfWeek(d) {
  const x = startOfDay(d);
  const fromMonday = (x.getDay() + 6) % 7; // duminică = 6
  return addDays(x, -fromMonday);
}

// Cele 7 zile ale săptămânii, de luni până duminică.
export function weekDays(d) {
  const first = startOfWeek(d);
  return Array.from({length: 7}, (_, i) => addDays(first, i));
}

// Grila lunii: 6 rânduri × 7 zile, începând cu lunea dinaintea zilei de 1.
export function monthGrid(d) {
  const first = startOfWeek(new Date(d.getFullYear(), d.getMonth(), 1));
  return Array.from({length: 42}, (_, i) => addDays(first, i));
}

// Rezervările care încep în ziua dată, ordonate după oră.
export function reservationsOn(items, day) {
  return items
    .filter((r) => sameDay(r.start, day))
    .sort((a, b) => a.start - b.start);
}

// Titlul de deasupra calendarului: „decembrie 2026” sau „30 nov. – 6 dec.”.
export function periodTitle(view, anchor) {
  if (view === 'month') {
    return anchor.toLocaleDateString('ro-RO', {month: 'long', year: 'numeric'});
  }
  const days = weekDays(anchor);
  const short = {day: 'numeric', month: 'short'};
  return (
    `${days[0].toLocaleDateString('ro-RO', short)} – ` +
    days[6].toLocaleDateString('ro-RO', {...short, year: 'numeric'})
  );
}

// Perioada următoare / anterioară: o lună sau o săptămână.
export function shift(view, anchor, step) {
  if (view === 'month') {
    return new Date(anchor.getFullYear(), anchor.getMonth() + step, 1);
  }
  return addDays(anchor, 7 * step);
}

// Ziua aleasă după schimbarea perioadei: azi, dacă e în perioada nouă,
// altfel prima zi a ei (1 ale lunii sau lunea săptămânii).
export function dayInPeriod(view, anchor) {
  const today = startOfDay(new Date());
  if (view === 'month') {
    const sameMonth =
      today.getFullYear() === anchor.getFullYear() &&
      today.getMonth() === anchor.getMonth();
    return sameMonth
      ? today
      : new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  }
  const days = weekDays(anchor);
  return days.some((d) => sameDay(d, today)) ? today : days[0];
}

// Ora ca număr zecimal: 14:30 → 14.5. Sfârșitul la miezul nopții (sau
// într-o zi următoare) contează ca 24, ca blocul să meargă până jos.
function hourOf(d, day) {
  if (!sameDay(d, day)) return d > day ? 24 : 0;
  return d.getHours() + d.getMinutes() / 60;
}

// Orele afișate în vederea pe săptămână: implicit 08–20, extinse dacă
// o rezervare începe mai devreme sau se termină mai târziu.
export function hourRange(items, days) {
  let from = CAL_START;
  let to = CAL_END;
  days.forEach((day) =>
    reservationsOn(items, day).forEach((r) => {
      from = Math.min(from, Math.floor(hourOf(r.start, day)));
      to = Math.max(to, Math.ceil(hourOf(r.end, day)));
    }),
  );
  return {from, to};
}

// Poziția și înălțimea unei rezervări în vederea pe săptămână (în %),
// față de intervalul de ore afișat.
export function blockPosition(r, day, range) {
  const total = range.to - range.from;
  const from = hourOf(r.start, day);
  const to = Math.max(hourOf(r.end, day), from + 0.5); // minim o jumătate de oră
  return {
    top: `${((from - range.from) / total) * 100}%`,
    height: `${((to - from) / total) * 100}%`,
  };
}
