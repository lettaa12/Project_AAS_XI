import { Router } from 'express';
import {
    getAddresses,
    createAddress,
    updateAddress,
    deleteAddress,
} from '../controllers/address.controller.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createAddressSchema, updateAddressSchema } from '../schemas/address.schemas.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getAddresses);
router.post('/', validateBody(createAddressSchema), createAddress);
router.put('/:id', validateBody(updateAddressSchema), updateAddress);
router.delete('/:id', deleteAddress);

export default router;