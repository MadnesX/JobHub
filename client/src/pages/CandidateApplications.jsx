import { Link } from 'react-router';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUSES, formatDate } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function CandidateApplications() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch('/candidate/applications');
  const owned = new Set(user.skills.map((s) => s.toLowerCase()));

  return (
    <>
      <h1>Candidaturile mele</h1>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (data.applications.length === 0 ? (
        <Empty>Nu ați aplicat încă. <Link to="/">Vedeți ofertele.</Link></Empty>
      ) : (
        <div className="grid">
          {data.applications.map(({ id, job, status, createdAt, cvName, history }) => (
            <article key={id} className="card">
              <h2><Link to={`/jobs/${job.id}`}>{job.title}</Link></h2>
              <p>{job.company.name}</p>
              <p><span className={`badge ${status}`}>{STATUSES[status]}</span></p>
              <p className="muted">Trimisă la {formatDate(createdAt)} · {cvName}</p>
              <p className="muted">
                Competențe potrivite: {job.technologies.filter((t) => owned.has(t.toLowerCase())).length}/{job.technologies.length}
              </p>
              <ol>
                {history.map((step) => <li key={step.status}>{STATUSES[step.status]} – {formatDate(step.at)}</li>)}
              </ol>
            </article>
          ))}
        </div>
      ))}
    </>
  );
}
