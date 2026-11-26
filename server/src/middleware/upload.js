import multer from 'multer';
import { config } from '../config.js';
import { badRequest } from '../utils/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxCvBytes, files: 1, fields: 5, fieldSize: 10 * 1024 },
  defParamCharset: 'utf8', // păstrează diacriticele din numele fișierului
  fileFilter: (req, file, done) => {
    const isPdf = file.mimetype === 'application/pdf' && /\.pdf$/i.test(file.originalname);
    done(isPdf ? null : badRequest('CV-ul trebuie să fie un fișier PDF.'), isPdf);
  },
}).single('cv');

/** Primește câmpul „cv” și verifică și semnătura reală a fișierului (%PDF-). */
export function uploadCv(req, res, next) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'CV-ul depășește limita de 5 MB.'
        : 'Formularul de încărcare este invalid.';
      return next(badRequest(message));
    }
    if (error) return next(error.status ? error : badRequest('Formularul de încărcare este invalid.'));
    if (!req.file) return next(badRequest('Atașați CV-ul în format PDF.'));
    if (req.file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      return next(badRequest('Fișierul nu este un PDF valid.'));
    }
    return next();
  });
}
