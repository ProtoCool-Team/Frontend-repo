// Echipele de cercetare (pagina „Echipe”).
// Backend-ul nu are încă rute pentru echipe, așa că deocamdată echipele
// se păstrează în browser (localStorage), indiferent de VITE_USE_MOCK.
// TODO (backend): GET /teams, POST /teams, POST /teams/{id}/members,
// DELETE /teams/{id}/members/{userId}; apoi înlocuim funcțiile de aici.

const KEY = 'rrm-teams';
const wait = (v) => new Promise((resolve) => setTimeout(() => resolve(v), 200));
const clone = (v) => JSON.parse(JSON.stringify(v));
const sameEmail = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Primele echipe, ca pagina să nu fie goală la prima deschidere:
// în una utilizatorul e coordonator, în cealaltă e membru.
function seed(me) {
  const member = (name, email, role = 'MEMBER') => ({name, email, role});
  return [
    {
      id: 't-1',
      name: 'Robotică socială (HRI)',
      project: 'Licență – interacțiune om–robot cu NAO',
      members: [
        member(me.name, me.email, 'COORDINATOR'),
        member('Ana Popescu', 'ana.popescu@student.usv.ro'),
        member('Dan Georgescu', 'dan.georgescu@student.usv.ro'),
      ],
    },
    {
      id: 't-2',
      name: 'Viziune artificială',
      project: 'Recunoașterea obiectelor pe clusterul GPU',
      members: [
        member('Mihai Ionescu', 'mihai.ionescu@usv.ro', 'COORDINATOR'),
        member(me.name, me.email),
      ],
    },
  ];
}

function readAll(me) {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // stocarea nu e disponibilă: pornim de la echipele inițiale
  }
  return seed(me);
}

function writeAll(teams) {
  try {
    localStorage.setItem(KEY, JSON.stringify(teams));
  } catch {
    // modificările rămân doar până la reîncărcarea paginii
  }
  return teams;
}

let cache = null;
const all = (me) => (cache ??= readAll(me));
const save = (teams) => (cache = writeAll(teams));

function fail(message) {
  return Promise.reject(new Error(message));
}

export const teamsApi = {
  // Echipele din care face parte utilizatorul.
  getMine: (me) =>
    wait(
      clone(
        all(me).filter((t) =>
          t.members.some((m) => sameEmail(m.email, me.email)),
        ),
      ),
    ),

  create: (me, {name, project}) => {
    if (all(me).some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      return fail('Există deja o echipă cu acest nume.');
    }
    const team = {
      id: `t-${Date.now()}`,
      name,
      project,
      members: [{name: me.name, email: me.email, role: 'COORDINATOR'}],
    };
    save([...all(me), team]);
    return wait(clone(team));
  },

  addMember: (me, teamId, {name, email}) => {
    const team = all(me).find((t) => t.id === teamId);
    if (team.members.some((m) => sameEmail(m.email, email))) {
      return fail('Persoana face deja parte din echipă.');
    }
    const member = {name, email: email.trim(), role: 'MEMBER'};
    save(
      all(me).map((t) =>
        t.id === teamId ? {...t, members: [...t.members, member]} : t,
      ),
    );
    return wait(clone(member));
  },

  // Coordonatorul scoate un membru, sau un membru pleacă singur.
  removeMember: (me, teamId, email) => {
    const team = all(me).find((t) => t.id === teamId);
    const target = team.members.find((m) => sameEmail(m.email, email));
    if (target?.role === 'COORDINATOR') {
      return fail('Coordonatorul nu poate fi scos din echipă.');
    }
    save(
      all(me).map((t) =>
        t.id === teamId
          ? {...t, members: t.members.filter((m) => !sameEmail(m.email, email))}
          : t,
      ),
    );
    return wait(null);
  },
};

export const isCoordinator = (team, me) =>
  team.members.some(
    (m) => m.role === 'COORDINATOR' && sameEmail(m.email, me.email),
  );
