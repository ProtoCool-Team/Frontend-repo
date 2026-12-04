// Calcule de dată pentru pagina „Calendar” (KAN-34).
// Săptămâna începe luni, ca în calendarele din România.

export const WEEKDAYS = ['Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm', 'Dum'];
export const CAL_START = 8; // prima oră din vederea pe săptămână
export const CAL_END = 20; // ultima oră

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

// Poziția și înălțimea unei rezervări în vederea pe săptămână (în %).
export function blockPosition(r) {
  const hours = (d) => d.getHours() + d.getMinutes() / 60;
  const total = CAL_END - CAL_START;
  const from = Math.max(hours(r.start), CAL_START);
  const to = Math.min(hours(r.end) || CAL_END, CAL_END);
  return {
    top: `${((from - CAL_START) / total) * 100}%`,
    height: `${(Math.max(to - from, 0.5) / total) * 100}%`,
  };
}
