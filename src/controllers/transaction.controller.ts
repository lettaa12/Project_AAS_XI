import { Request, Response } from 'express';
import { pool } from '../config/database.js';

// 1. Checkout item keranjang yang dicentang (is_selected = TRUE)
export const checkout = async (req: Request, res: Response): Promise<void> => {
    const client = await pool.connect();

    try {
        const userId = req.user?.userId;
        const { address_id, delivery_method, notes } = req.body;

        await client.query('BEGIN');

        // Validasi kepemilikan alamat jika bukan pickup
        let validAddressId: number | null = null;
        if (delivery_method !== 'pickup') {
            const addressRes = await client.query(
                'SELECT address_id FROM addresses WHERE address_id = $1 AND user_id = $2',
                [address_id, userId]
            );
            if (addressRes.rows.length === 0) {
                await client.query('ROLLBACK');
                res.status(404).json({ message: 'Alamat pengiriman tidak valid atau tidak ditemukan' });
                return;
            }
            validAddressId = addressRes.rows[0].address_id;
        }

        // Ambil item keranjang yang dicentang beserta kunci baris produk (FOR UPDATE) agar stok aman
        const cartItemsRes = await client.query(
            `SELECT 
         c.cart_id,
         c.product_id,
         c.quantity,
         p.title,
         p.price,
         p.stock
       FROM carts c
       JOIN products p ON c.product_id = p.product_id
       WHERE c.user_id = $1 AND c.is_selected = TRUE
       FOR UPDATE OF p`,
            [userId]
        );

        if (cartItemsRes.rows.length === 0) {
            await client.query('ROLLBACK');
            res.status(400).json({ message: 'Pilih minimal 1 produk di keranjang untuk checkout' });
            return;
        }

        // Cek ketersediaan stok & hitung subtotal + total_amount
        let subtotalProducts = 0;
        const itemsToInsert: Array<{
            product_id: number;
            quantity: number;
            unit_price: number;
            subtotal: number;
        }> = [];

        for (const item of cartItemsRes.rows) {
            if (item.stock < item.quantity) {
                await client.query('ROLLBACK');
                res.status(400).json({
                    message: `Stok produk "${item.title}" tidak mencukupi (tersisa ${item.stock})`,
                });
                return;
            }

            const unitPrice = Number(item.price);
            const itemSubtotal = unitPrice * Number(item.quantity);
            subtotalProducts += itemSubtotal;

            itemsToInsert.push({
                product_id: item.product_id,
                quantity: item.quantity,
                unit_price: unitPrice,
                subtotal: itemSubtotal,
            });
        }

        const deliveryFee = delivery_method === 'gosend' ? 5000 : 0;
        const totalAmount = subtotalProducts + deliveryFee;

        // Simpan ke tabel transactions
        const trxRes = await client.query(
            `INSERT INTO transactions (
         user_id,
         address_id,
         delivery_method,
         delivery_fee,
         subtotal,
         total_amount,
         status,
         notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'Checked Out', $7)
       RETURNING *`,
            [
                userId,
                validAddressId,
                delivery_method,
                deliveryFee,
                subtotalProducts,
                totalAmount,
                notes || null,
            ]
        );
        const transaction = trxRes.rows[0];

        // Simpan detail ke transaction_items & kurangi stok produk
        for (const item of itemsToInsert) {
            await client.query(
                `INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
                [transaction.transaction_id, item.product_id, item.quantity, item.unit_price]
            );

            await client.query(
                `UPDATE products
         SET stock = stock - $1
         WHERE product_id = $2`,
                [item.quantity, item.product_id]
            );
        }

        // Hapus item yang sudah di-checkout dari keranjang
        await client.query(
            'DELETE FROM carts WHERE user_id = $1 AND is_selected = TRUE',
            [userId]
        );

        await client.query('COMMIT');

        res.status(201).json({
            message: 'Pesanan berhasil di-checkout',
            data: {
                ...transaction,
                items: itemsToInsert,
            },
        });
    } catch (error: unknown) {
        await client.query('ROLLBACK');
        const err = error as { message?: string; code?: string; detail?: string };
        console.error('Error checkout:', error);
        res.status(500).json({
            message: 'Gagal memproses checkout', error: err.message || 'Unknown error',
            code: err.code,
            detail: err.detail,
        });
    } finally {
        client.release();
    }
};

// 2. Riwayat transaksi milik Pelanggan yang login
export const getMyTransactions = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;

        const result = await pool.query(
            `SELECT 
         t.*,
         a.recipient_name,
         a.phone AS recipient_phone,
         a.full_address,
         COALESCE(
           json_agg(
             json_build_object(
               'item_id', ti.item_id,
               'product_id', ti.product_id,
               'title', p.title,
               'image_url', p.image_url,
               'price', ti.unit_price,
               'unit_price', ti.unit_price,
               'quantity', ti.quantity,
               'subtotal', (ti.quantity * ti.unit_price)
             )
           ) FILTER (WHERE ti.item_id IS NOT NULL),
           '[]'
         ) AS items
       FROM transactions t
       LEFT JOIN addresses a ON t.address_id = a.address_id
       LEFT JOIN transaction_items ti ON t.transaction_id = ti.transaction_id
       LEFT JOIN products p ON ti.product_id = p.product_id
       WHERE t.user_id = $1
       GROUP BY t.transaction_id, a.address_id
       ORDER BY t.created_at DESC`,
            [userId]
        );

        res.status(200).json({ data: result.rows });
    } catch (error) {
        console.error('Error getMyTransactions:', error);
        res.status(500).json({ message: 'Gagal mengambil riwayat transaksi' });
    }
};

// 3. Laporan seluruh transaksi pelanggan (Khusus Admin)
export const getAllTransactionsAdmin = async (req: Request, res: Response): Promise<void> => {
    try {
        const result = await pool.query(
            `SELECT 
         t.*,
         u.username AS customer_name,
         u.email AS customer_email,
         u.phone AS customer_phone,
         a.recipient_name,
         a.phone AS recipient_phone,
         a.full_address,
         COALESCE(
           json_agg(
             json_build_object(
               'item_id', ti.item_id,
               'product_id', ti.product_id,
               'title', p.title,
               'image_url', p.image_url,
               'unit_price', ti.unit_price,
               'quantity', ti.quantity,
               'subtotal', (ti.quantity * ti.unit_price)
             )
           ) FILTER (WHERE ti.item_id IS NOT NULL),
           '[]'
         ) AS items
       FROM transactions t
       JOIN users u ON t.user_id = u.user_id
       LEFT JOIN addresses a ON t.address_id = a.address_id
       LEFT JOIN transaction_items ti ON t.transaction_id = ti.transaction_id
       LEFT JOIN products p ON ti.product_id = p.product_id
       GROUP BY t.transaction_id, u.user_id, a.address_id
       ORDER BY t.created_at DESC`
        );

        res.status(200).json({ data: result.rows });
    } catch (error) {
        console.error('Error getAllTransactionsAdmin:', error);
        res.status(500).json({ message: 'Gagal mengambil laporan transaksi' });
    }
};

// 4. Update status pesanan oleh Admin (misal: 'Checked Out' -> 'Diproses' / 'Selesai')
export const updateTransactionStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const result = await pool.query(
            `UPDATE transactions
       SET status = $1
       WHERE transaction_id = $2
       RETURNING *`,
            [status, id]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Transaksi tidak ditemukan' });
            return;
        }

        res.status(200).json({
            message: 'Status transaksi berhasil diperbarui',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error updateTransactionStatus:', error);
        res.status(500).json({ message: 'Gagal memperbarui status transaksi' });
    }
};