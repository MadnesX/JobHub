import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import ApplyForm from '../components/ApplyForm.jsx';
import KanbanBoard from '../components/KanbanBoard.jsx';
import Protected from '../components/Protected.jsx';
import { AuthContext } from '../context/AuthContext.jsx';
import AuthPage from '../pages/AuthPage.jsx';
import JobDetails from '../pages/JobDetails.jsx';
import Jobs from '../pages/Jobs.jsx';
import { validateJob } from '../validation.js';

// simulare (mock) pentru Axios: nicio cerere reală nu pleacă din teste
vi.mock('axios', () => {
  const instance = {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  };
  return { default: { create: () => instance } };
});
const http = axios.create();

const job = {
  id: '1', title: 'Dezvoltator React', city: 'Iași', workMode: 'remote', level: 'junior',
  salaryMin: 5000, salaryMax: 7000, currency: 'RON', technologies: ['React'],
  company: { name: 'Firma SRL' }, description: 'Descriere', expiresAt: '2030-01-01T00:00:00.000Z',
  acceptingApplications: true,
};

const page = (data) => ({ data: { success: true, page: 1, pages: 1, ...data } });
const apiError = (message) => ({ response: { data: { message } } });
const pdf = () => new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });

function renderAt(element, { url = '/', path = '/', user = null } = {}) {
  return render(
    <AuthContext.Provider value={{ user, loading: false, authenticate: vi.fn() }}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path={path} element={element} />
          {path !== '/login' && <Route path="/login" element={<p>Pagina de login</p>} />}
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('lista de oferte', () => {
  it('arată încărcarea, apoi ofertele', async () => {
    http.get.mockResolvedValue(page({ jobs: [job], total: 1 }));
    renderAt(<Jobs />);
    expect(screen.getByRole('status')).toHaveTextContent('Se încarcă');
    expect(await screen.findByRole('link', { name: 'Dezvoltator React' })).toHaveAttribute('href', '/jobs/1');
  });

  it('arată starea de listă goală', async () => {
    http.get.mockResolvedValue(page({ jobs: [], total: 0 }));
    renderAt(<Jobs />);
    expect(await screen.findByText('Nu există oferte pentru aceste criterii.')).toBeInTheDocument();
  });

  it('arată eroarea și permite reîncercarea', async () => {
    let calls = 0;
    http.get.mockImplementation(async (url) => {
      if (url.startsWith('/jobs') && (calls += 1) === 1) throw apiError('A picat');
      return page({ jobs: [job], total: 1 });
    });
    renderAt(<Jobs />);
    expect(await screen.findByRole('alert')).toHaveTextContent('A picat');
    await userEvent.click(screen.getByRole('button', { name: 'Reîncearcă' }));
    expect(await screen.findByText('Dezvoltator React')).toBeInTheDocument();
  });

  it('trimite filtrele alese către API', async () => {
    http.get.mockResolvedValue(page({ jobs: [], total: 0 }));
    renderAt(<Jobs />);
    await userEvent.type(screen.getByLabelText('Oraș'), 'Iași');
    await userEvent.selectOptions(screen.getByLabelText('Mod de lucru'), 'remote');
    await userEvent.click(screen.getByRole('button', { name: 'Caută' }));
    await waitFor(() =>
      expect(http.get).toHaveBeenLastCalledWith('/jobs?city=Ia%C8%99i&workMode=remote', expect.anything()));
  });
});

describe('prima pagină', () => {
  it('afișează statisticile primite de la API', async () => {
    http.get.mockImplementation(async (url) =>
      page(url === '/stats' ? { stats: { jobs: 4, companies: 2, candidates: 7 } } : { jobs: [], total: 0 }));
    renderAt(<Jobs />);
    expect(await screen.findByText('joburi deschise', { exact: false })).toHaveTextContent('4');
  });
});

describe('pagina ofertei', () => {
  it('nu afișează formularul pentru o ofertă închisă', async () => {
    http.get.mockResolvedValue({ data: { job: { ...job, acceptingApplications: false } } });
    renderAt(<JobDetails />, { url: '/jobs/1', path: '/jobs/:id', user: { role: 'candidate' } });
    expect(await screen.findByText('Oferta nu mai primește candidaturi.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Trimite candidatura' })).not.toBeInTheDocument();
  });
});

describe('formularul de aplicare', () => {
  const submit = () => userEvent.click(screen.getByRole('button', { name: 'Trimite candidatura' }));

  it('validează câmpurile și refuză un fișier care nu e PDF', async () => {
    renderAt(<ApplyForm jobId="1" />);
    await userEvent.upload(
      screen.getByLabelText(/CV/),
      new File(['x'], 'cv.docx', { type: 'application/msword' }),
      { applyAccept: false },
    );
    await submit();
    expect(screen.getByText('CV-ul trebuie să fie un fișier PDF.')).toBeInTheDocument();
    expect(screen.getByText('Număr de telefon invalid.')).toBeInTheDocument();
    expect(http.post).not.toHaveBeenCalled();
  });

  it('trimite CV-ul ca FormData și confirmă', async () => {
    http.post.mockResolvedValue({ data: { success: true } });
    renderAt(<ApplyForm jobId="1" />);
    await userEvent.type(screen.getByLabelText('Telefon'), '0712345678');
    await userEvent.upload(screen.getByLabelText(/CV/), pdf());
    await submit();
    expect(await screen.findByText(/Candidatura a fost trimisă/)).toBeInTheDocument();
    const [url, body] = http.post.mock.calls[0];
    expect(url).toBe('/jobs/1/applications');
    expect(body.get('cv').name).toBe('cv.pdf');
  });

  it('afișează mesajul serverului la 409', async () => {
    http.post.mockRejectedValue(apiError('Ați aplicat deja la această ofertă.'));
    renderAt(<ApplyForm jobId="1" />);
    await userEvent.type(screen.getByLabelText('Telefon'), '0712345678');
    await userEvent.upload(screen.getByLabelText(/CV/), pdf());
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Ați aplicat deja');
  });
});

describe('Kanban, acces și validare', () => {
  it('oferă doar tranzițiile permise', async () => {
    const onMove = vi.fn();
    const application = {
      id: 'a', status: 'received', nextStatuses: ['screening', 'rejected'], phone: '0712345678',
      matchScore: 50, message: '', candidate: { name: 'Ion', email: 'ion@test.ro', skills: [] },
    };
    render(<KanbanBoard applications={[application]} onMove={onMove} onDownload={vi.fn()} />);
    expect(screen.queryByRole('button', { name: '→ Angajat' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '→ Selecție' }));
    expect(onMove).toHaveBeenCalledWith(application, 'screening');
  });

  it('redirecționează vizitatorul de pe o rută protejată', () => {
    renderAt(<Protected role="company" />, { url: '/company', path: '/company' });
    expect(screen.getByText('Pagina de login')).toBeInTheDocument();
  });

  it('cere numele companiei la înregistrarea unei firme', async () => {
    renderAt(<AuthPage mode="register" />);
    await userEvent.selectOptions(screen.getByLabelText('Tip de cont'), 'company');
    await userEvent.click(screen.getByRole('button', { name: 'Creează contul' }));
    expect(screen.getByLabelText('Numele companiei')).toHaveAttribute('aria-invalid', 'true');
  });

  it('semnalează salariul minim mai mare decât maximul', () => {
    const errors = validateJob({
      title: 'Titlu', description: 'x'.repeat(30), city: 'Iași', salaryMin: '9000', salaryMax: '5000',
      technologies: 'React', expiresAt: '2030-01-01',
    });
    expect(Object.keys(errors)).toEqual(['salaryMax']);
  });
});
