import { Router } from 'express';
import {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
} from '../controllers/cart.controller.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { addToCartSchema, updateCartItemSchema } from '../schemas/cart.schemas.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getCart);
router.post('/', validateBody(addToCartSchema), addToCart);
router.put('/:cartId', validateBody(updateCartItemSchema), updateCartItem);
router.delete('/clear', clearCart);
router.delete('/:cartId', removeCartItem);

export default router;