import { Request, Response } from 'express';
import { pool } from '../config/database.js';

// Lihat isi keranjang milik user yang login + hitung subtotal & total terpilih
export const getCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;

        const result = await pool.query(
            `SELECT 
         c.cart_id,
         c.user_id,
         c.product_id,
         c.quantity,
         c.is_selected,
         c.created_at,
         p.title,
         p.price,
         p.stock,
         p.image_url,
         (p.price * c.quantity) AS item_subtotal
       FROM carts c
       JOIN products p ON c.product_id = p.product_id
       WHERE c.user_id = $1
       ORDER BY c.cart_id DESC`,
            [userId]
        );

        const selectedTotal = result.rows
            .filter((item) => item.is_selected)
            .reduce((sum, item) => sum + Number(item.item_subtotal), 0);

        res.status(200).json({
            data: result.rows,
            selected_total: selectedTotal,
        });
    } catch (error) {
        console.error('Error getCart:', error);
        res.status(500).json({ message: 'Gagal mengambil data keranjang' });
    }
};

// Tambah produk ke keranjang (jika sudah ada, tambahkan quantity-nya)
export const addToCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { product_id, quantity } = req.body;

        // Pastikan produk ada & cek stok
        const productRes = await pool.query(
            'SELECT product_id, title, stock FROM products WHERE product_id = $1',
            [product_id]
        );
        if (productRes.rows.length === 0) {
            res.status(404).json({ message: 'Produk tidak ditemukan' });
            return;
        }

        const product = productRes.rows[0];
        if (product.stock < quantity) {
            res.status(400).json({ message: `Stok ${product.title} tidak mencukupi (tersisa ${product.stock})` });
            return;
        }

        const existingCart = await pool.query(
            'SELECT * FROM carts WHERE user_id = $1 AND product_id = $2',
            [userId, product_id]
        );

        if (existingCart.rows.length > 0) {
            const currentItem = existingCart.rows[0];
            const newQty = currentItem.quantity + quantity;

            if (newQty > product.stock) {
                res.status(400).json({ message: `Total quantity melebihi stok (${product.stock})` });
                return;
            }

            const updated = await pool.query(
                `UPDATE carts
         SET quantity = $1, is_selected = TRUE
         WHERE cart_id = $2 AND user_id = $3
         RETURNING *`,
                [newQty, currentItem.cart_id, userId]
            );

            res.status(200).json({ message: 'Jumlah item di keranjang diperbarui', data: updated.rows[0] });
            return;
        }

        const inserted = await pool.query(
            `INSERT INTO carts (user_id, product_id, quantity, is_selected)
       VALUES ($1, $2, $3, TRUE)
       RETURNING *`,
            [userId, product_id, quantity]
        );

        res.status(201).json({ message: 'Produk ditambahkan ke keranjang', data: inserted.rows[0] });
    } catch (error) {
        console.error('Error addToCart:', error);
        res.status(500).json({ message: 'Gagal menambahkan produk ke keranjang' });
    }
};

// Update quantity atau status centang (is_selected) per item di keranjang
export const updateCartItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { cartId } = req.params;
        const { quantity, is_selected } = req.body;

        const cartRes = await pool.query(
            `SELECT c.*, p.stock
       FROM carts c
       JOIN products p ON c.product_id = p.product_id
       WHERE c.cart_id = $1 AND c.user_id = $2`,
            [cartId, userId]
        );

        if (cartRes.rows.length === 0) {
            res.status(404).json({ message: 'Item keranjang tidak ditemukan' });
            return;
        }

        const current = cartRes.rows[0];
        const nextQty = quantity ?? current.quantity;
        const nextSelected = typeof is_selected === 'boolean' ? is_selected : current.is_selected;

        if (nextQty > current.stock) {
            res.status(400).json({ message: `Quantity melebihi stok tersedia (${current.stock})` });
            return;
        }

        const updated = await pool.query(
            `UPDATE carts
       SET quantity = $1, is_selected = $2
       WHERE cart_id = $3 AND user_id = $4
       RETURNING *`,
            [nextQty, nextSelected, cartId, userId]
        );

        res.status(200).json({ message: 'Keranjang diperbarui', data: updated.rows[0] });
    } catch (error) {
        console.error('Error updateCartItem:', error);
        res.status(500).json({ message: 'Gagal memperbarui item keranjang' });
    }
};

// Hapus 1 item dari keranjang
export const removeCartItem = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { cartId } = req.params;

        const deleted = await pool.query(
            'DELETE FROM carts WHERE cart_id = $1 AND user_id = $2 RETURNING *',
            [cartId, userId]
        );

        if (deleted.rows.length === 0) {
            res.status(404).json({ message: 'Item keranjang tidak ditemukan' });
            return;
        }

        res.status(200).json({ message: 'Item berhasil dihapus dari keranjang' });
    } catch (error) {
        console.error('Error removeCartItem:', error);
        res.status(500).json({ message: 'Gagal menghapus item keranjang' });
    }
};

// Hapus seluruh isi keranjang milik user
export const clearCart = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        await pool.query('DELETE FROM carts WHERE user_id = $1', [userId]);
        res.status(200).json({ message: 'Seluruh isi keranjang berhasil dikosongkan' });
    } catch (error) {
        console.error('Error clearCart:', error);
        res.status(500).json({ message: 'Gagal mengosongkan keranjang' });
    }
};