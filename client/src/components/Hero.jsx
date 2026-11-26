import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../useFetch.js';

// [cheie, iconiță, singular, plural]
const STATS = [
  ['candidates', '👨‍💻', 'candidat', 'candidați'],
  ['companies', '🏢', 'companie', 'companii'],
  ['jobs', '📄', 'job deschis', 'joburi deschise'],
];

/** Bannerul primei pagini, cu cifrele reale ale platformei. */
export default function Hero() {
  const { user } = useAuth();
  const { data } = useFetch('/stats');
  const publish = !user ? '/register?role=company' : user.role === 'company' ? '/company/jobs/new' : null;

  const search = () => document.getElementById('search')?.querySelector('input')?.focus();

  return (
    <section className="hero">
      <h1>Găsește jobul care ți se potrivește</h1>
      <p>Oportunități pentru dezvoltatori IT, de la stagiar la senior.</p>
      <div className="actions">
        <button type="button" className="light" onClick={search}>Caută joburi</button>
        {publish && <Link to={publish} className="button outline">Publică un job</Link>}
      </div>
      {data?.stats && (
        <ul className="hero-stats">
          {STATS.map(([key, icon, one, many]) => (
            <li key={key}>
              <span aria-hidden="true">{icon}</span> <strong>{data.stats[key]}</strong> {data.stats[key] === 1 ? one : many}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
