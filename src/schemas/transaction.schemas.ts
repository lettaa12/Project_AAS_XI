import { z } from 'zod';

export const checkoutSchema = z
    .object({
        address_id: z.coerce.number().int().positive().nullable().optional(),
        delivery_method: z.enum(['gosend', 'pickup'], {
            message: 'Metode pengiriman harus gojek, admin_delivery, atau pickup',
        }),
    })
    .refine(
        (data) => {
            if (data.delivery_method !== 'pickup' && !data.address_id) {
                return false;
            }
            return true;
        },
        {
            message: 'Alamat pengiriman wajib dipilih untuk metode Gojek atau Diantar Admin',
            path: ['address_id'],
        }
    );

export const updateTransactionStatusSchema = z.object({
    status: z.string().min(2, { message: 'Status transaksi wajib diisi' }),
});