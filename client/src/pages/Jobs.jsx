import { useSearchParams } from 'react-router';
import Field from '../components/Field.jsx';
import Hero from '../components/Hero.jsx';
import JobCard from '../components/JobCard.jsx';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { LEVELS, WORK_MODES } from '../labels.js';
import { useFetch } from '../useFetch.js';

const options = (map) => [
  <option key="" value="">Oricare</option>,
  ...Object.entries(map).map(([value, label]) => <option key={value} value={value}>{label}</option>),
];

export default function Jobs() {
  // filtrele stau în URL, deci o căutare poate fi salvată sau distribuită
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useFetch(`/jobs?${params}`);
  const page = Number(params.get('page')) || 1;

  function search(event) {
    event.preventDefault();
    const entries = [...new FormData(event.target)].filter(([, value]) => value.trim());
    setParams(new URLSearchParams(entries));
  }

  const goTo = (next) => {
    const copy = new URLSearchParams(params);
    copy.set('page', next);
    setParams(copy);
  };

  const input = (name, props) => <input name={name} defaultValue={params.get(name) ?? ''} {...props} />;
  const select = (name, map) => <select name={name} defaultValue={params.get(name) ?? ''}>{options(map)}</select>;

  return (
    <>
      <Hero />
      {/* key: resincronizează câmpurile la navigarea înapoi/înainte */}
      <form id="search" key={params.toString()} onSubmit={search} className="jobs-layout" role="search">
        <div className="card search-bar">
          <span aria-hidden="true">🔍</span>
          <input
            name="q"
            type="search"
            maxLength={100}
            defaultValue={params.get('q') ?? ''}
            aria-label="Caută după titlu, companie sau tehnologie"
            placeholder="Caută după titlu, companie sau tehnologie"
          />
          <button type="submit">Caută</button>
        </div>

        <aside className="card filters" aria-label="Filtre">
          <h2>Filtre</h2>
          <Field label="Oraș">{input('city', { maxLength: 60 })}</Field>
          <Field label="Mod de lucru">{select('workMode', WORK_MODES)}</Field>
          <Field label="Experiență">{select('level', LEVELS)}</Field>
          <Field label="Tehnologii">{input('tech', { maxLength: 200, placeholder: 'React, Node.js' })}</Field>
          <Field label="Salariu de la">{input('salaryMin', { type: 'number', min: 1 })}</Field>
          <Field label="Salariu până la">{input('salaryMax', { type: 'number', min: 1 })}</Field>
          <Field label="Moneda">{select('currency', { RON: 'RON', EUR: 'EUR' })}</Field>
          <div className="actions">
            <button type="submit">Aplică filtrele</button>
            <button type="button" className="secondary" onClick={() => setParams({})}>Resetează</button>
          </div>
        </aside>

        <section className="results" aria-label="Rezultate">
          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={reload} />}
          {data && (data.jobs.length === 0 ? (
            <Empty>Nu există oferte pentru aceste criterii.</Empty>
          ) : (
            <>
              <p className="muted" aria-live="polite">Oferte găsite: {data.total}</p>
              <div className="grid">{data.jobs.map((job) => <JobCard key={job.id} job={job} />)}</div>
              <nav className="pagination" aria-label="Paginare">
                <button type="button" disabled={page <= 1} onClick={() => goTo(page - 1)}>Înapoi</button>
                <span>Pagina {data.page} din {data.pages}</span>
                <button type="button" disabled={page >= data.pages} onClick={() => goTo(page + 1)}>Înainte</button>
              </nav>
            </>
          ))}
        </section>
      </form>
    </>
  );
}
