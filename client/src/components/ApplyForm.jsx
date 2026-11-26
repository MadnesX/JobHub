import { useState } from 'react';
import { api, errorMessage } from '../api.js';
import { validateApplication } from '../validation.js';
import Field from './Field.jsx';

export default function ApplyForm({ jobId }) {
  const [values, setValues] = useState({ phone: '', message: '', file: null });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ sending: false, error: '', done: false });
  const set = (name, value) => setValues((current) => ({ ...current, [name]: value }));

  async function submit(event) {
    event.preventDefault();
    const found = validateApplication(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = new FormData();
    body.append('phone', values.phone.trim());
    body.append('message', values.message);
    body.append('cv', values.file);
    setStatus({ sending: true, error: '', done: false });
    try {
      await api.post(`/jobs/${jobId}/applications`, body);
      setStatus({ sending: false, error: '', done: true });
    } catch (error) {
      setStatus({ sending: false, error: errorMessage(error), done: false });
    }
  }

  if (status.done) return <p className="success" role="status">Candidatura a fost trimisă. Mult succes!</p>;

  return (
    <form onSubmit={submit} noValidate className="card">
      <h2>Aplică la această ofertă</h2>
      <Field label="Telefon" error={errors.phone}>
        <input type="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} />
      </Field>
      <Field label="Mesaj (opțional)" error={errors.message}>
        <textarea rows="4" value={values.message} onChange={(e) => set('message', e.target.value)} />
      </Field>
      <Field label="CV (PDF, maximum 5 MB)" error={errors.cv}>
        <input type="file" accept="application/pdf,.pdf" onChange={(e) => set('file', e.target.files[0] ?? null)} />
      </Field>
      {status.error && <p className="field-error" role="alert">{status.error}</p>}
      <button type="submit" disabled={status.sending}>
        {status.sending ? 'Se trimite…' : 'Trimite candidatura'}
      </button>
    </form>
  );
}
