import { useState } from 'react';
import { api, errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import PhotoUpload from '../components/PhotoUpload.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { COMPANY_STATUSES, splitList } from '../labels.js';

/** Profilul candidatului (competențe) sau al companiei, în funcție de rol. */
export default function Profile() {
  const { user, setUser } = useAuth();
  const isCompany = user.role === 'company';
  const [values, setValues] = useState(() => {
    if (!isCompany) return { name: user.name, skills: user.skills.join(', ') };
    const { name, city, website, description } = user.company;
    return { name, city, website, description };
  });
  const [message, setMessage] = useState({ text: '', failed: false });

  const bind = (name) => ({
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    try {
      const body = isCompany ? values : { name: values.name, skills: splitList(values.skills) };
      const { data } = await api.put(`/${user.role}/profile`, body);
      setUser(data.user);
      setMessage({ text: 'Profil salvat.', failed: false });
    } catch (error) {
      setMessage({ text: errorMessage(error), failed: true });
    }
  }

  return (    
  <>
      {!isCompany && <PhotoUpload name={user.name} />}
    <form onSubmit={submit} className="card narrow">
      <h1>{isCompany ? 'Profil companie' : 'Profilul meu'}</h1>
      {isCompany && <p className="muted">Stare: {COMPANY_STATUSES[user.company.status]}</p>}
      <Field label={isCompany ? 'Numele companiei' : 'Nume'}>
        <input required minLength="2" maxLength={isCompany ? 100 : 80} {...bind('name')} />
      </Field>
      {isCompany ? (
        <>
          <Field label="Oraș"><input maxLength="60" {...bind('city')} /></Field>
          <Field label="Site web"><input type="url" maxLength="200" placeholder="https://" {...bind('website')} /></Field>
          <Field label="Descriere"><textarea rows="6" maxLength="2000" {...bind('description')} /></Field>
        </>
      ) : (
        <Field label="Competențe (separate prin virgulă)">
          <input placeholder="React, Node.js, MongoDB" {...bind('skills')} />
        </Field>
      )}
      {message.text && (
        <p className={message.failed ? 'field-error' : 'success'} role="status">{message.text}</p>
      )}
      <button type="submit">Salvează</button>
    </form>
    </>
  );
}
