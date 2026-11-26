import { useState } from 'react';
import { api, errorMessage } from '../api.js';
import Field from '../components/Field.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { COMPANY_STATUSES } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function Admin() {
  const [filter, setFilter] = useState('pending');
  const { data, error, loading, reload } = useFetch(`/admin/companies${filter ? `?status=${filter}` : ''}`);
  const [failure, setFailure] = useState('');

  async function decide(id, status) {
    setFailure('');
    try {
      await api.patch(`/admin/companies/${id}/status`, { status });
      reload();
    } catch (err) {
      setFailure(errorMessage(err));
    }
  }

  return (
    <>
      <h1>Aprobarea companiilor</h1>
      <Field label="Filtrează după stare">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Toate</option>
          {Object.entries(COMPANY_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Field>
      {failure && <ErrorState message={failure} />}
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.companies.length === 0 ? <Empty>Nu există companii în această stare.</Empty> : (
        <div className="grid">
          {data.companies.map(({ id, name, email, company }) => (
            <article key={id} className="card">
              <h2>{company.name}</h2>
              <p>{name} · {email}</p>
              <p className="muted">{COMPANY_STATUSES[company.status]}</p>
              <div className="actions">
                {company.status !== 'approved' && (
                  <button type="button" onClick={() => decide(id, 'approved')}>Aprobă</button>
                )}
                {company.status !== 'rejected' && (
                  <button type="button" className="danger" onClick={() => decide(id, 'rejected')}>Respinge</button>
                )}
              </div>
            </article>
          ))}
        </div>
      ))}
    </>
  );
}
