import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, errorMessage } from '../api.js';
import KanbanBoard from '../components/KanbanBoard.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { STATUSES } from '../labels.js';
import { useFetch } from '../useFetch.js';

export default function JobApplications() {
  const { id } = useParams();
  const { data, error, loading, reload } = useFetch(`/jobs/${id}/applications`);
  const [failure, setFailure] = useState('');

  async function move(application, status) {
    setFailure('');
    // „angajat” și „respins” sunt stări finale, deci cerem confirmare
    if (['hired', 'rejected'].includes(status) && application.nextStatuses.includes(status)
      && !window.confirm(`Marcați candidatura drept „${STATUSES[status]}”? Pasul nu poate fi anulat.`)) return;
    try {
      await api.patch(`/company/applications/${application.id}/status`, { status });
    } catch (err) {
      setFailure(errorMessage(err));
    }
    reload();
  }

  // descărcarea trece prin Axios ca să trimită tokenul JWT
  async function download(application) {
    setFailure('');
    try {
      const { data: blob } = await api.get(`/company/applications/${application.id}/cv`, { responseType: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), { href: url, download: application.cvName });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailure('CV-ul nu a putut fi descărcat.');
    }
  }

  return (
    <>
      <p><Link to="/company">← Ofertele mele</Link></p>
      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <>
          <h1>Candidaturi: {data.job.title}</h1>
          {failure && <ErrorState message={failure} />}
          {data.applications.length === 0 ? (
            <Empty>Nu există încă nicio candidatură.</Empty>
          ) : (
            <KanbanBoard applications={data.applications} onMove={move} onDownload={download} />
          )}
        </>
      )}
    </>
  );
}
