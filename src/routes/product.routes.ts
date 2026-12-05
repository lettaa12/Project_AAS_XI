import { Router } from 'express';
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

// Categories
router.get('/categories', getCategories);
router.post(
    '/categories',
    authenticateToken,
    requireAdmin,
    upload.single('image'),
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
    upload.single('image'),
    validateBody(createProductSchema),
    createProduct
);
router.put(
    '/products/:id',
    authenticateToken,
    requireAdmin,
    upload.single('image'),
    validateBody(updateProductSchema),
    updateProduct
);
router.delete('/products/:id', authenticateToken, requireAdmin, deleteProduct);

export default router;