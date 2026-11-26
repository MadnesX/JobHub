import { Link } from 'react-router';
import { LEVELS, WORK_MODES, formatSalary } from '../labels.js';

const COLORS = {
  react: 'blue', 'node.js': 'green', mongodb: 'darkgreen', typescript: 'sky', docker: 'blue',
  javascript: 'yellow', css: 'purple', playwright: 'red',
};

export const Tags = ({ items }) => (
  <ul className="tags">
    {items.map((item) => <li key={item} className={COLORS[item.toLowerCase()]}>{item}</li>)}
  </ul>
);

const Info = ({ icon, children }) => <li><span aria-hidden="true">{icon}</span> {children}</li>;

export default function JobCard({ job }) {
  return (
    <article className="card job-card">
      <p className="company">
        <span className="avatar" aria-hidden="true">{job.company.name[0]}</span> {job.company.name}
      </p>
      <h2><Link to={`/jobs/${job.id}`}>{job.title}</Link></h2>
      <ul className="info">
        <Info icon="📍">{job.city}</Info>
        <Info icon="🏠">{WORK_MODES[job.workMode]}</Info>
        <Info icon="🎓">{LEVELS[job.level]}</Info>
      </ul>
      <p className="salary"><span aria-hidden="true">💰</span> {formatSalary(job)}</p>
      <Tags items={job.technologies} />
      <Link to={`/jobs/${job.id}`} className="button more">
        Află mai multe<span className="sr-only"> despre {job.title}</span>
      </Link>
    </article>
  );
}
