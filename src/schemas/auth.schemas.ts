import { z } from 'zod';

export const registerSchema = z.object({
    name: z.string().min(3, { message: 'Nama minimal 3 karakter' }),
    email: z.string().email({ message: 'Format email tidak valid' }),
    password: z.string().min(6, { message: 'Password minimal 6 karakter' }),
    phone: z.string().min(10, { message: 'Nomor telepon minimal 10 digit' }).optional(),
});

export const loginSchema = z.object({
    email: z.string().email({ message: 'Format email tidak valid' }),
    password: z.string().min(1, { message: 'Password wajib diisi' }),
});