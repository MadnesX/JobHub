import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { uploadPhoto } from '../middleware/uploadPhoto.js';
import { validate } from '../middleware/validate.js';
import { User } from '../models/User.js';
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
// poza de profil: fiecare candidat o vede și o modifică doar pe a lui
router.get('/photo', async (req, res) => {
  const { photo } = await User.findById(req.user._id).select('+photo');
  res.json({ success: true, photo: photo ?? null });
});

router.put('/photo', uploadPhoto, async (req, res) => {
  const photo = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  await User.updateOne({ _id: req.user._id }, { photo });
  res.json({ success: true, photo });
});

router.delete('/photo', async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $unset: { photo: 1 } });
  res.status(204).end();
});
export default router;
