import { config } from '../config.js';
import { notFound } from '../utils/errors.js';

export const unknownRoute = () => {
  throw notFound('Ruta nu există.');
};

/** Middleware centralizat: toate erorile ies în formatul { success: false, message }. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  let status = error.status ?? error.statusCode ?? 500;
  let { message } = error;

  if (error.type === 'entity.parse.failed') message = 'JSON invalid.';
  if (error.type === 'entity.too.large') message = 'Cererea este prea mare.';
  if (error.code === 11000) {
    status = 409;
    message = 'Înregistrarea există deja.';
  }
  if (status >= 500) {
    if (!config.isTest) console.error(error);
    message = 'A apărut o eroare neprevăzută.';
  }

  res.status(status).json({ success: false, message, ...(error.errors && status < 500 && { errors: error.errors }) });
}
