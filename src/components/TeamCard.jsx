import {Icon} from './Icons.jsx';

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

// Un card de echipă: numele, proiectul și lista membrilor.
export default function TeamCard({team, me, coordinator, onAdd, onRemove}) {
  const isMe = (m) => m.email.toLowerCase() === me.email.toLowerCase();
  return (
    <article className="team-card panel">
      <header className="team-head">
        <div>
          <h2>{team.name}</h2>
          {team.project && <p className="muted">{team.project}</p>}
        </div>
        <span className={coordinator ? 'team-role coord' : 'team-role'}>
          {coordinator ? 'Coordonezi echipa' : 'Membru'}
        </span>
      </header>

      <p className="team-count muted">
        {team.members.length === 1
          ? '1 membru'
          : `${team.members.length} membri`}
      </p>
      <ul className="team-members">
        {team.members.map((m) => (
          <li key={m.email}>
            <span className="team-avatar" aria-hidden="true">
              {initials(m.name)}
            </span>
            <span className="team-person">
              <strong>
                {m.name}
                {isMe(m) && <small className="muted"> (tu)</small>}
              </strong>
              <small className="muted">{m.email}</small>
            </span>
            {m.role === 'COORDINATOR' && (
              <span className="team-badge">Coordonator</span>
            )}
            {coordinator && m.role !== 'COORDINATOR' && (
              <button
                className="btn btn-outline-danger btn-sm"
                onClick={() => onRemove(team, m)}
              >
                Elimină
              </button>
            )}
          </li>
        ))}
      </ul>

      <footer className="team-foot">
        {coordinator ? (
          <button
            className="btn btn-outline btn-sm"
            onClick={() => onAdd(team)}
          >
            <Icon name="plus" size={14} />
            Adaugă membru
          </button>
        ) : (
          <button
            className="btn btn-outline-danger btn-sm"
            onClick={() =>
              onRemove(
                team,
                team.members.find((m) => isMe(m)),
              )
            }
          >
            Părăsește echipa
          </button>
        )}
      </footer>
    </article>
  );
}
