import { useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatSalary } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function CompanyJobs() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch('/company/jobs');
  const [failure, setFailure] = useState('');

  async function run(request) {
    setFailure('');
    try {
      await request();
      reload();
    } catch (err) {
      setFailure(errorMessage(err));
    }
  }

  const toggle = (job) => run(() =>
    api.patch(`/company/jobs/${job.id}/status`, { status: job.status === 'open' ? 'closed' : 'open' }));
  const remove = (job) => {
    if (window.confirm(`Ștergeți oferta „${job.title}”?`)) run(() => api.delete(`/company/jobs/${job.id}`));
  };

  return (
    <>
      <h1>Ofertele mele</h1>
      {user.company.status !== 'approved' && (
        <p className="warning">
          {user.company.status === 'pending'
            ? 'Compania așteaptă aprobarea administratorului. Ofertele nu sunt încă publice.'
            : 'Compania a fost respinsă de administrator. Ofertele nu sunt publice.'}
        </p>
      )}
      <p><Link to="/company/jobs/new" className="button">Ofertă nouă</Link></p>
      {failure && <ErrorState message={failure} />}
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.jobs.length === 0 ? <Empty>Nu ați publicat încă nicio ofertă.</Empty> : (
        <div className="grid">
          {data.jobs.map((job) => (
            <article key={job.id} className="card">
              <h2>{job.title}</h2>
              <p>{job.city} · {formatSalary(job)}</p>
              <p className="muted">
                {job.status === 'closed' ? 'Închisă' : job.acceptingApplications ? 'Deschisă' : 'Expirată'}
                {' · '}expiră la {formatDate(job.expiresAt)}
              </p>
              <div className="actions">
                <Link to={`/company/jobs/${job.id}/applications`} className="button">
                  Candidaturi ({job.applicationCount})
                </Link>
                <Link to={`/company/jobs/${job.id}/edit`}>Editează</Link>
                <button type="button" className="secondary" onClick={() => toggle(job)}>
                  {job.status === 'open' ? 'Închide' : 'Redeschide'}
                </button>
                {job.applicationCount === 0 && (
                  <button type="button" className="danger" onClick={() => remove(job)}>Șterge</button>
                )}
              </div>
            </article>
          ))}
        </div>
      ))}
    </>
  );
}
