import { z } from 'zod';

export const createCategorySchema = z.object({
    category_name: z.string().min(2, { message: 'Nama kategori minimal 2 karakter' }),
});

export const createProductSchema = z.object({
    category_id: z.coerce.number().int().positive({ message: 'Kategori wajib dipilih' }),
    title: z.string().min(2, { message: 'Judul produk minimal 2 karakter' }),
    description: z.string().optional(),
    price: z.coerce.number().positive({ message: 'Harga harus lebih dari 0' }),
    stock: z.coerce.number().int().min(0, { message: 'Stok tidak boleh negatif' }),
});

export const updateProductSchema = createProductSchema.partial();