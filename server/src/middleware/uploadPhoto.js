import multer from 'multer';
import { badRequest } from '../utils/errors.js';

const MAX_PHOTO_BYTES = 1024 * 1024; // 1 MB

// primii octeți ai fișierului arată tipul lui real, indiferent de nume
const SIGNATURES = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
};
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
}).single('photo');
/** Primește câmpul „photo” și acceptă doar imagini JPG sau PNG de maximum 1 MB. */
export function uploadPhoto(req, res, next) {
  upload(req, res, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') return next(badRequest('Poza depășește limita de 1 MB.'));
    if (error) return next(badRequest('Formularul de încărcare este invalid.'));
    if (!req.file) return next(badRequest('Alegeți o poză.'));

    const signature = SIGNATURES[req.file.mimetype];
    const isImage = signature?.every((byte, index) => req.file.buffer[index] === byte);
    if (!isImage) return next(badRequest('Poza trebuie să fie în format JPG sau PNG.'));
    return next();
  });
}