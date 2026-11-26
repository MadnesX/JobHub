import { badRequest } from '../utils/errors.js';

/**
 * Validează params / query / body cu scheme zod. Rezultatul curat ajunge în req.valid
 * (req.query este doar pentru citire în Express 5).
 */
export const validate = (schemas) => (req, res, next) => {
  req.valid ??= {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw badRequest(errors[0].message, errors);
    }
    req.valid[part] = result.data;
  }
  next();
};
