import { Link, useParams } from 'react-router';
import ApplyForm from '../components/ApplyForm.jsx';
import { Tags } from '../components/JobCard.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { LEVELS, WORK_MODES, formatDate, formatSalary } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch(`/jobs/${id}`);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { job } = data;

  let apply = <p><Link to="/login" state={{ from: `/jobs/${id}` }}>Autentificați-vă ca să aplicați.</Link></p>;
  if (!job.acceptingApplications) apply = <p className="state">Oferta nu mai primește candidaturi.</p>;
  else if (user?.role === 'candidate') apply = <ApplyForm key={id} jobId={id} />;
  else if (user) apply = <p className="muted">Doar conturile de candidat pot aplica.</p>;

  return (
    <div className="split">
      <article>
        <h1>{job.title}</h1>
        <p>{job.company.name} · {job.city} · {WORK_MODES[job.workMode]} · {LEVELS[job.level]}</p>
        <p className="salary">{formatSalary(job)}</p>
        <p className="muted">Expiră la {formatDate(job.expiresAt)}</p>
        <Tags items={job.technologies} />
        <p className="description">{job.description}</p>
        {job.company.description && (
          <>
            <h2>Despre companie</h2>
            <p className="description">{job.company.description}</p>
          </>
        )}
        {job.company.website && <a href={job.company.website} rel="noreferrer" target="_blank">Site-ul companiei</a>}
      </article>
      <aside>{apply}</aside>
    </div>
  );
}
