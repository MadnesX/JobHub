import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { LEVELS, WORK_MODES, splitList } from '../labels.js';
import { useFetch } from '../useFetch.js';
import { validateJob } from '../validation.js';

const EMPTY = {
  title: '', description: '', city: '', workMode: 'hybrid', level: 'junior',
  salaryMin: '', salaryMax: '', currency: 'RON', technologies: '', expiresAt: '',
};

const toForm = (job) => ({
  ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, job[key]])),
  technologies: job.technologies.join(', '),
  expiresAt: job.expiresAt.slice(0, 10),
});

function Editor({ id, initial }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);

  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });
  const field = (name, label, control) => <Field label={label} error={errors[name]}>{control}</Field>;
  const choices = (map) => Object.entries(map).map(([value, label]) => <option key={value} value={value}>{label}</option>);

  async function submit(event) {
    event.preventDefault();
    const found = validateJob(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    const body = {
      ...values,
      salaryMin: Number(values.salaryMin),
      salaryMax: Number(values.salaryMax),
      technologies: splitList(values.technologies),
    };
    setSending(true);
    setFailure('');
    try {
      await (id ? api.put(`/company/jobs/${id}`, body) : api.post('/company/jobs', body));
      navigate('/company');
    } catch (error) {
      setFailure(errorMessage(error));
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card narrow">
      <h1>{id ? 'Editează oferta' : 'Ofertă nouă'}</h1>
      {field('title', 'Titlu', <input {...bind('title')} />)}
      {field('description', 'Descriere', <textarea rows="7" {...bind('description')} />)}
      {field('city', 'Oraș', <input {...bind('city')} />)}
      {field('workMode', 'Mod de lucru', <select {...bind('workMode')}>{choices(WORK_MODES)}</select>)}
      {field('level', 'Nivel de experiență', <select {...bind('level')}>{choices(LEVELS)}</select>)}
      {field('salaryMin', 'Salariu minim', <input type="number" min="1" {...bind('salaryMin')} />)}
      {field('salaryMax', 'Salariu maxim', <input type="number" min="1" {...bind('salaryMax')} />)}
      {field('currency', 'Moneda', <select {...bind('currency')}><option>RON</option><option>EUR</option></select>)}
      {field('technologies', 'Tehnologii (separate prin virgulă)', <input {...bind('technologies')} />)}
      {field('expiresAt', 'Valabilă până la', <input type="date" {...bind('expiresAt')} />)}
      {failure && <p className="field-error" role="alert">{failure}</p>}
      <button type="submit" disabled={sending}>Salvează</button>
    </form>
  );
}

function EditJob({ id }) {
  const { data, error, loading, reload } = useFetch(`/company/jobs/${id}`);
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return <Editor id={id} initial={toForm(data.job)} />;
}

export default function JobForm() {
  const { id } = useParams();
  return id ? <EditJob key={id} id={id} /> : <Editor key="new" initial={EMPTY} />;
}
