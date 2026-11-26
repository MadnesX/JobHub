import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as authService from '../services/authService.js';
import { loginBody, registerBody } from '../validators/schemas.js';

const router = Router();

// protecție împotriva ghicirii parolelor
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { success: false, message: 'Prea multe încercări. Reveniți peste câteva minute.' },
});

router.post('/register', limiter, validate({ body: registerBody }), async (req, res) => {
  res.status(201).json({ success: true, ...(await authService.register(req.valid.body)) });
});

router.post('/login', limiter, validate({ body: loginBody }), async (req, res) => {
  res.json({ success: true, ...(await authService.login(req.valid.body)) });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
});

export default router;
