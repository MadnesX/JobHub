/** Eroare cu un cod de stare HTTP, tratată de middleware-ul centralizat. */
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const badRequest = (message, errors) => new HttpError(400, message, errors);
export const unauthorized = (message = 'Autentificare necesară.') => new HttpError(401, message);
export const forbidden = (message = 'Nu aveți drepturi pentru această acțiune.') => new HttpError(403, message);
export const notFound = (message = 'Resursa nu există.') => new HttpError(404, message);
export const conflict = (message) => new HttpError(409, message);
