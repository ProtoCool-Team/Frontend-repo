import {useState} from 'react';
import Field from './Field.jsx';
import Modal from './Modal.jsx';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Fereastra „Echipă nouă” sau „Adaugă membru”, după `mode`.
export default function TeamFormModal({mode, team, onSave, onClose}) {
  const isTeam = mode === 'team';
  const [values, setValues] = useState({name: '', project: '', email: ''});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (field) => (e) => setValues({...values, [field]: e.target.value});

  function validate() {
    const e = {};
    if (!values.name.trim()) {
      e.name = isTeam ? 'Completează numele echipei.' : 'Completează numele.';
    }
    if (!isTeam && !EMAIL.test(values.email.trim())) {
      e.email = 'Adresa de email nu este validă.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const ok = await onSave({
      name: values.name.trim(),
      project: values.project.trim(),
      email: values.email.trim(),
    });
    if (!ok) setSaving(false);
  }

  return (
    <Modal
      title={isTeam ? 'Echipă nouă' : `Adaugă membru în „${team.name}”`}
      onClose={onClose}
    >
      <form className="form" onSubmit={submit} noValidate>
        <Field
          label={isTeam ? 'Numele echipei' : 'Nume și prenume'}
          error={errors.name}
        >
          <input
            value={values.name}
            onChange={set('name')}
            placeholder={isTeam ? 'ex. Robotică socială' : 'ex. Ana Popescu'}
          />
        </Field>
        {isTeam ? (
          <Field label="Proiect (opțional)">
            <input
              value={values.project}
              onChange={set('project')}
              placeholder="ex. Licență – navigare autonomă"
            />
          </Field>
        ) : (
          <Field label="Email universitar" error={errors.email}>
            <input
              type="email"
              value={values.email}
              onChange={set('email')}
              placeholder="nume.prenume@student.usv.ro"
            />
          </Field>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Renunță
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {isTeam ? 'Creează echipa' : 'Adaugă membrul'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
