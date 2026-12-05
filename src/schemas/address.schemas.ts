import { z } from 'zod';

export const createAddressSchema = z.object({
    recipient_name: z.string().min(2, { message: 'Nama penerima minimal 2 karakter' }),
    phone: z.string().min(10, { message: 'Nomor telepon penerima minimal 10 digit' }),
    full_address: z.string().min(5, { message: 'Alamat lengkap minimal 5 karakter' }),
});

export const updateAddressSchema = createAddressSchema.partial();