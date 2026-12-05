import { z } from 'zod';

export const addToCartSchema = z.object({
    product_id: z.coerce.number().int().positive({ message: 'product_id wajib valid' }),
    quantity: z.coerce.number().int().min(1, { message: 'Quantity minimal 1' }).default(1),
});

export const updateCartItemSchema = z.object({
    quantity: z.coerce.number().int().min(1).optional(),
    is_selected: z.boolean().optional(),
});