import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { STATUSES } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function CompanyStats() {
  const { data, error, loading, reload } = useFetch('/company/stats');
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const { total, perJob, funnel, averageDaysToHire } = data.stats;

  return (
    <>
      <h1>Statistici de recrutare</h1>
      {total === 0 ? <Empty>Statisticile apar după prima candidatură.</Empty> : (
        <div className="grid">
          <section className="card">
            <h2>Candidaturi pe ofertă (total {total})</h2>
            <ul className="bars">
              {perJob.map((job) => (
                <li key={job.jobId}>
                  <span>{job.title}: {job.applications}</span>
                  <progress max={total} value={job.applications} aria-label={job.title} />
                </li>
              ))}
            </ul>
          </section>
          <section className="card">
            <h2>Conversia pe etape</h2>
            <table>
              <thead><tr><th>Etapa</th><th>Candidați</th><th>Din etapa anterioară</th></tr></thead>
              <tbody>
                {funnel.map((step) => (
                  <tr key={step.status}>
                    <td>{STATUSES[step.status]}</td><td>{step.count}</td><td>{step.conversion}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>Durata medie până la angajare: {averageDaysToHire === null ? 'fără angajări' : `${averageDaysToHire} zile`}</p>
          </section>
        </div>
      )}
    </>
  );
}
