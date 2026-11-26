import { useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router';
import { errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateAccount } from '../validation.js';

const HOME = { company: '/company', candidate: '/candidate', admin: '/admin' };
const EMPTY = { role: 'candidate', name: '', email: '', password: '', companyName: '' };

/** Autentificare (mode="login") sau creare de cont (mode="register"). */
export default function AuthPage({ mode }) {
  const { user, authenticate } = useAuth();
  const { state } = useLocation();
  const [query] = useSearchParams();
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    role: query.get('role') === 'company' ? 'company' : 'candidate',
  }));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const isRegister = mode === 'register';

  if (user) return <Navigate to={state?.from ?? HOME[user.role]} replace />;

  const bind = (name) => ({
    name,
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    const found = isRegister ? validateAccount(values) : {};
    setErrors(found);
    if (Object.keys(found).length) return;
    const { companyName, ...rest } = values;
    const body = isRegister
      ? { ...rest, ...(values.role === 'company' && { companyName }) }
      : { email: values.email, password: values.password };
    setSending(true);
    setFailure('');
    try {
      await authenticate(mode, body);
    } catch (error) {
      setFailure(errorMessage(error));
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card narrow">
      <h1>{isRegister ? 'Cont nou' : 'Autentificare'}</h1>
      {isRegister && (
        <>
          <Field label="Tip de cont">
            <select {...bind('role')}>
              <option value="candidate">Candidat</option>
              <option value="company">Companie</option>
            </select>
          </Field>
          <Field label="Numele dumneavoastră" error={errors.name}>
            <input autoComplete="name" {...bind('name')} />
          </Field>
          {values.role === 'company' && (
            <Field label="Numele companiei" error={errors.companyName}>
              <input autoComplete="organization" {...bind('companyName')} />
            </Field>
          )}
        </>
      )}
      <Field label="E-mail" error={errors.email}>
        <input type="email" autoComplete="email" {...bind('email')} />
      </Field>
      <Field label="Parolă" error={errors.password}>
        <input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} {...bind('password')} />
      </Field>
      {failure && <p className="field-error" role="alert">{failure}</p>}
      <button type="submit" disabled={sending}>{isRegister ? 'Creează contul' : 'Intră în cont'}</button>
    </form>
  );
}
