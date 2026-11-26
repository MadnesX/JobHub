import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listForCandidate } from '../services/applicationService.js';
import { candidateProfileBody } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, requireRole('candidate'));

router.get('/applications', async (req, res) => {
  res.json({ success: true, applications: await listForCandidate(req.user._id) });
});

router.put('/profile', validate({ body: candidateProfileBody }), async (req, res) => {
  req.user.set(req.valid.body);
  await req.user.save();
  res.json({ success: true, user: req.user.toPublic() });
});

export default router;
