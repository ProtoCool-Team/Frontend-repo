// Secțiunile paginii Administrare: resurse, utilizatori (KAN-20) și
// cererile de rezervare care așteaptă aprobare.
const TABS = [
  ['admin', 'Resurse'],
  ['users', 'Utilizatori și roluri'],
  ['approvals', 'Cereri de aprobare'],
];

export default function AdminTabs({page, onNavigate}) {
  return (
    <div className="chips" role="tablist" aria-label="Secțiuni administrare">
      {TABS.map(([key, label]) => (
        <button
          key={key}
          role="tab"
          aria-selected={page === key}
          className={page === key ? 'chip active' : 'chip'}
          onClick={() => onNavigate(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
