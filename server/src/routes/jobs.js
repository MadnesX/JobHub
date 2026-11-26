import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadCv } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import * as applications from '../services/applicationService.js';
import * as jobs from '../services/jobService.js';
import { applicationBody, idParams, jobQuery } from '../validators/schemas.js';

const router = Router();

router.get('/', validate({ query: jobQuery }), async (req, res) => {
  res.json({ success: true, ...(await jobs.listPublicJobs(req.valid.query)) });
});

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json({ success: true, job: jobs.toJobDto(await jobs.findPublicJob(req.valid.params.id)) });
});

router.post(
  '/:id/applications',
  authenticate,
  requireRole('candidate'),
  validate({ params: idParams }),
  async (req, res, next) => {
    await applications.assertCanApply(req.valid.params.id, req.user._id);
    next();
  },
  uploadCv,
  validate({ body: applicationBody }),
  async (req, res) => {
    const application = await applications.apply({
      jobId: req.valid.params.id,
      candidateId: req.user._id,
      file: req.file,
      ...req.valid.body,
    });
    res.status(201).json({ success: true, application });
  },
);

// candidaturile unei oferte: doar compania proprietară
router.get(
  '/:id/applications',
  authenticate,
  requireRole('company'),
  validate({ params: idParams }),
  async (req, res) => {
    res.json({ success: true, ...(await applications.listForJob(req.valid.params.id, req.user._id)) });
  },
);

export default router;
