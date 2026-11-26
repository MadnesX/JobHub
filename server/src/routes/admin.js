import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { companyQuery, companyStatusBody, idParams } from '../validators/schemas.js';
import { notFound } from '../utils/errors.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

router.get('/companies', validate({ query: companyQuery }), async (req, res) => {
  const { status } = req.valid.query;
  const companies = await User.find({ role: 'company', ...(status && { 'company.status': status }) })
    .sort({ createdAt: -1 });
  res.json({ success: true, companies: companies.map((c) => c.toPublic()) });
});

router.patch('/companies/:id/status', validate({ params: idParams, body: companyStatusBody }), async (req, res) => {
  const user = await User.findOne({ _id: req.valid.params.id, role: 'company' });
  if (!user) throw notFound('Compania nu există.');
  user.company.status = req.valid.body.status;
  await user.save();
  res.json({ success: true, company: user.toPublic() });
});

export default router;
