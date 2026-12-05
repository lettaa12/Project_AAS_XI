import { Request, Response } from 'express';
import { pool } from '../config/database.js';
import { uploadBufferToCloudinary } from '../utils/cloudinaryUpload.js';

// --- CATEGORIES ---
export const getCategories = async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await pool.query('SELECT * FROM categories ORDER BY category_id ASC');
        res.status(200).json({ data: result.rows });
    } catch (error) {
        console.error('Error getCategories:', error);
        res.status(500).json({ message: 'Gagal mengambil data kategori' });
    }
};

export const createCategory = async (req: Request, res: Response): Promise<void> => {
    try {
        const { category_name } = req.body;

        if (!category_name || !String(category_name).trim()) {
            res.status(400).json({ message: 'Nama kategori wajib diisi' });
            return;
        }

        let imageUrl: string | null = null;
        if (req.file) {
            imageUrl = await uploadBufferToCloudinary(req.file.buffer);
        }

        const result = await pool.query(
            `INSERT INTO categories (category_name, image_url)
       VALUES ($1, $2)
       RETURNING *`,
            [String(category_name).trim(), imageUrl]
        );

        res.status(201).json({
            message: 'Kategori berhasil ditambahkan',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error createCategory:', error);
        res.status(500).json({ message: 'Gagal menambahkan kategori' });
    }
};

// --- PRODUCTS ---
export const getProducts = async (req: Request, res: Response): Promise<void> => {
    try {
        const { category_id, search } = req.query;

        let query = `
      SELECT p.*, c.category_name
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      WHERE 1=1
    `;
        const params: unknown[] = [];

        if (category_id) {
            params.push(Number(category_id));
            query += ` AND p.category_id = $${params.length}`;
        }

        if (search && String(search).trim() !== '') {
            params.push(`%${String(search).trim()}%`);
            query += ` AND (p.title ILIKE $${params.length} OR p.description ILIKE $${params.length})`;
        }

        query += ' ORDER BY p.product_id DESC';

        const result = await pool.query(query, params);
        res.status(200).json({ data: result.rows });
    } catch (error) {
        console.error('Error getProducts:', error);
        res.status(500).json({ message: 'Gagal mengambil data produk' });
    }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT p.*, c.category_name
       FROM products p
       JOIN categories c ON p.category_id = c.category_id
       WHERE p.product_id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Produk tidak ditemukan' });
            return;
        }

        res.status(200).json({ data: result.rows[0] });
    } catch (error) {
        console.error('Error getProductById:', error);
        res.status(500).json({ message: 'Gagal mengambil detail produk' });
    }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { category_id, title, description, price, stock } = req.body;

        let imageUrl: string | null = null;
        if (req.file) {
            imageUrl = await uploadBufferToCloudinary(req.file.buffer);
        }

        const result = await pool.query(
            `INSERT INTO products (category_id, title, description, price, stock, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [category_id, title, description || null, price, stock, imageUrl]
        );

        res.status(201).json({
            message: 'Produk berhasil ditambahkan',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error createProduct:', error);
        res.status(500).json({ message: 'Gagal menambahkan produk' });
    }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;

        const existing = await pool.query('SELECT * FROM products WHERE product_id = $1', [id]);
        if (existing.rows.length === 0) {
            res.status(404).json({ message: 'Produk tidak ditemukan' });
            return;
        }

        const current = existing.rows[0];
        let imageUrl = current.image_url;

        if (req.file) {
            imageUrl = await uploadBufferToCloudinary(req.file.buffer);
        }

        const categoryId = req.body.category_id ?? current.category_id;
        const title = req.body.title ?? current.title;
        const description = req.body.description ?? current.description;
        const price = req.body.price ?? current.price;
        const stock = req.body.stock ?? current.stock;

        const result = await pool.query(
            `UPDATE products
       SET category_id = $1,
           title = $2,
           description = $3,
           price = $4,
           stock = $5,
           image_url = $6,
           updated_at = CURRENT_TIMESTAMP
       WHERE product_id = $7
       RETURNING *`,
            [categoryId, title, description, price, stock, imageUrl, id]
        );

        res.status(200).json({
            message: 'Produk berhasil diperbarui',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error updateProduct:', error);
        res.status(500).json({ message: 'Gagal memperbarui produk' });
    }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'DELETE FROM products WHERE product_id = $1 RETURNING *',
            [id]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Produk tidak ditemukan' });
            return;
        }

        res.status(200).json({ message: 'Produk berhasil dihapus' });
    } catch (error) {
        console.error('Error deleteProduct:', error);
        res.status(500).json({ message: 'Gagal menghapus produk' });
    }
};