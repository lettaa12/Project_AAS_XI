import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
    getCategories,
    createCategory,
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} from '../controllers/product.controller.js';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';
import {
    createCategorySchema,
    createProductSchema,
    updateProductSchema,
} from '../schemas/product.schemas.js';

const router = Router();

const uploadImageSingle = (req: Request, res: Response, next: NextFunction): void => {
    upload.single('image')(req, res, (err: unknown) => {
        if (err) {
            const message =
                err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
                    ? 'Ukuran foto maksimal 2 MB'
                    : err instanceof Error
                        ? err.message
                        : 'Gagal memproses file gambar';
            res.status(400).json({ message });
            return;
        }
        next();
    });
};

// Categories
router.get('/categories', getCategories);
router.post(
    '/categories',
    authenticateToken,
    requireAdmin,
    uploadImageSingle,
    validateBody(createCategorySchema),
    createCategory
);

// Products
router.get('/products', getProducts);
router.get('/products/:id', getProductById);
router.post(
    '/products',
    authenticateToken,
    requireAdmin,
    uploadImageSingle,
    validateBody(createProductSchema),
    createProduct
);
router.put(
    '/products/:id',
    authenticateToken,
    requireAdmin,
    uploadImageSingle,
    validateBody(updateProductSchema),
    updateProduct
);
router.delete('/products/:id', authenticateToken, requireAdmin, deleteProduct);

export default router;