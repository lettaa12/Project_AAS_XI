import multer from 'multer';
import path from 'path';

const storage = multer.memoryStorage();
const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

export const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // Maksimal 2MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isImageMime = file.mimetype.startsWith('image/');
    const isImageExt = allowedExtensions.includes(ext);

    if (isImageMime || isImageExt) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar yang diizinkan!'));
    }
  },
});