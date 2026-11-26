import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as applications from '../services/applicationService.js';
import * as jobs from '../services/jobService.js';
import {
  applicationStatusBody, companyProfileBody, idParams, jobBody, jobStatusBody,
} from '../validators/schemas.js';

const router = Router();
router.use(authenticate, requireRole('company'));

router.put('/profile', validate({ body: companyProfileBody }), async (req, res) => {
  Object.assign(req.user.company, req.valid.body); // starea de aprobare nu poate fi modificată aici
  await req.user.save();
  res.json({ success: true, user: req.user.toPublic() });
});

router.get('/jobs', async (req, res) => {
  res.json({ success: true, jobs: await jobs.listCompanyJobs(req.user._id) });
});

router.post('/jobs', validate({ body: jobBody }), async (req, res) => {
  res.status(201).json({ success: true, job: await jobs.createJob(req.user._id, req.valid.body) });
});

router.get('/jobs/:id', validate({ params: idParams }), async (req, res) => {
  const job = await jobs.findOwnJob(req.valid.params.id, req.user._id);
  res.json({ success: true, job: jobs.toJobDto(job) });
});

router.put('/jobs/:id', validate({ params: idParams, body: jobBody }), async (req, res) => {
  const job = await jobs.updateJob(req.valid.params.id, req.user._id, req.valid.body);
  res.json({ success: true, job });
});

router.patch('/jobs/:id/status', validate({ params: idParams, body: jobStatusBody }), async (req, res) => {
  const job = await jobs.setJobStatus(req.valid.params.id, req.user._id, req.valid.body.status);
  res.json({ success: true, job });
});

router.delete('/jobs/:id', validate({ params: idParams }), async (req, res) => {
  await jobs.deleteJob(req.valid.params.id, req.user._id);
  res.status(204).end();
});

router.patch(
  '/applications/:id/status',
  validate({ params: idParams, body: applicationStatusBody }),
  async (req, res) => {
    const application = await applications.changeStatus(req.valid.params.id, req.user._id, req.valid.body.status);
    res.json({ success: true, application });
  },
);

router.get('/applications/:id/cv', validate({ params: idParams }), async (req, res) => {
  const { data, name } = await applications.getCv(req.valid.params.id, req.user._id);
  res.attachment(name).set('Cache-Control', 'private, no-store').type('application/pdf').send(data);
});

router.get('/stats', async (req, res) => {
  res.json({ success: true, stats: await applications.companyStats(req.user._id) });
});

export default router;
