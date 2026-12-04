import {useCallback, useEffect, useState} from 'react';
import {isCoordinator, teamsApi} from '../api/teams.js';
import {getCurrentUser} from '../auth.js';
import {Icon} from '../components/Icons.jsx';
import Modal from '../components/Modal.jsx';
import TeamCard from '../components/TeamCard.jsx';
import TeamFormModal from '../components/TeamFormModal.jsx';
import '../teams.css';

// Pagina „Echipe”: echipele din care faci parte și membrii lor.
export default function TeamsPage({notify}) {
  const me = getCurrentUser();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // {mode: 'team'} | {mode, team}
  const [removing, setRemoving] = useState(null); // {team, member}

  const load = useCallback(async () => {
    setTeams(await teamsApi.getMine(me));
    setLoading(false);
    // me se citește din sesiune; nu se schimbă cât e deschisă pagina.
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(values) {
    try {
      if (form.mode === 'team') {
        await teamsApi.create(me, values);
        notify(`Echipa „${values.name}” a fost creată.`);
      } else {
        await teamsApi.addMember(me, form.team.id, values);
        notify(`${values.name} a fost adăugat în „${form.team.name}”.`);
      }
      setForm(null);
      load();
      return true;
    } catch (e) {
      notify(e.message, 'error');
      return false;
    }
  }

  async function remove() {
    const {team, member} = removing;
    const leaving = member.email.toLowerCase() === me.email.toLowerCase();
    try {
      await teamsApi.removeMember(me, team.id, member.email);
      notify(
        leaving
          ? `Ai părăsit echipa „${team.name}”.`
          : `${member.name} a fost scos din „${team.name}”.`,
      );
      load();
    } catch (e) {
      notify(e.message, 'error');
    }
    setRemoving(null);
  }

  const leaving =
    removing && removing.member.email.toLowerCase() === me.email.toLowerCase();

  return (
    <main className="page">
      <p className="crumbs">
        Acasă / <strong>Echipe</strong>
      </p>
      <div className="page-head">
        <div>
          <h1>Echipele mele</h1>
          <p className="subtitle">
            Echipele de cercetare din care faci parte și membrii lor
          </p>
        </div>
        <button
          className="btn btn-primary btn-lg"
          onClick={() => setForm({mode: 'team'})}
        >
          <Icon name="plus" size={16} />
          Echipă nouă
        </button>
      </div>

      {loading ? (
        <p className="panel empty">Se încarcă echipele…</p>
      ) : teams.length === 0 ? (
        <div className="panel empty">
          <p>Nu faci parte din nicio echipă. Creează una și adaugă colegii.</p>
        </div>
      ) : (
        <div className="team-grid">
          {teams.map((t) => (
            <TeamCard
              key={t.id}
              team={t}
              me={me}
              coordinator={isCoordinator(t, me)}
              onAdd={(team) => setForm({mode: 'member', team})}
              onRemove={(team, member) => setRemoving({team, member})}
            />
          ))}
        </div>
      )}

      {form && (
        <TeamFormModal
          mode={form.mode}
          team={form.team}
          onSave={save}
          onClose={() => setForm(null)}
        />
      )}
      {removing && (
        <Modal
          title={leaving ? 'Părăsești echipa?' : 'Elimini membrul?'}
          onClose={() => setRemoving(null)}
          size="sm"
        >
          <p className="modal-text">
            {leaving ? (
              <>
                Nu vei mai face parte din <strong>{removing.team.name}</strong>.
              </>
            ) : (
              <>
                <strong>{removing.member.name}</strong> nu va mai face parte din{' '}
                <strong>{removing.team.name}</strong>.
              </>
            )}
          </p>
          <div className="modal-actions">
            <button
              className="btn btn-outline"
              onClick={() => setRemoving(null)}
            >
              Renunță
            </button>
            <button className="btn btn-danger" onClick={remove}>
              {leaving ? 'Părăsește echipa' : 'Elimină membrul'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
