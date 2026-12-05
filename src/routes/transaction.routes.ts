import { Router } from 'express';
import {
  checkout,
  getMyTransactions,
  getAllTransactionsAdmin,
  updateTransactionStatus,
} from '../controllers/transaction.controller.js';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  checkoutSchema,
  updateTransactionStatusSchema,
} from '../schemas/transaction.schemas.js';

const router = Router();

router.use(authenticateToken);

// Pelanggan
router.post('/checkout', validateBody(checkoutSchema), checkout);
router.get('/my', getMyTransactions);

// Admin
router.get('/admin', requireAdmin, getAllTransactionsAdmin);
router.put(
  '/:id/status',
  requireAdmin,
  validateBody(updateTransactionStatusSchema),
  updateTransactionStatus
);

export default router;