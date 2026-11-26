import { Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import Protected from './components/Protected.jsx';
import { Empty } from './components/States.jsx';
import Admin from './pages/Admin.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CandidateApplications from './pages/CandidateApplications.jsx';
import CompanyJobs from './pages/CompanyJobs.jsx';
import CompanyStats from './pages/CompanyStats.jsx';
import JobApplications from './pages/JobApplications.jsx';
import JobDetails from './pages/JobDetails.jsx';
import JobForm from './pages/JobForm.jsx';
import Jobs from './pages/Jobs.jsx';
import Profile from './pages/Profile.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Jobs />} />
        <Route path="jobs/:id" element={<JobDetails />} />
        <Route path="login" element={<AuthPage key="login" mode="login" />} />
        <Route path="register" element={<AuthPage key="register" mode="register" />} />
        <Route path="company" element={<Protected role="company" />}>
          <Route index element={<CompanyJobs />} />
          <Route path="jobs/new" element={<JobForm />} />
          <Route path="jobs/:id/edit" element={<JobForm />} />
          <Route path="jobs/:id/applications" element={<JobApplications />} />
          <Route path="stats" element={<CompanyStats />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="candidate" element={<Protected role="candidate" />}>
          <Route index element={<CandidateApplications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="admin" element={<Protected role="admin" />}>
          <Route index element={<Admin />} />
        </Route>
        <Route path="*" element={<Empty>Pagina nu există.</Empty>} />
      </Route>
    </Routes>
  );
}
