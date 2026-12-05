import { Request, Response } from 'express';
import { pool } from '../config/database.js';

export const getAddresses = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const result = await pool.query(
            'SELECT * FROM addresses WHERE user_id = $1 ORDER BY address_id DESC',
            [userId]
        );
        res.status(200).json({ data: result.rows });
    } catch (error) {
        console.error('Error getAddresses:', error);
        res.status(500).json({ message: 'Gagal mengambil daftar alamat' });
    }
};

export const createAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { recipient_name, phone, full_address } = req.body;

        const result = await pool.query(
            `INSERT INTO addresses (user_id, recipient_name, phone, full_address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
            [userId, recipient_name, phone, full_address]
        );

        res.status(201).json({
            message: 'Alamat berhasil ditambahkan',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error createAddress:', error);
        res.status(500).json({ message: 'Gagal menambahkan alamat' });
    }
};

export const updateAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;

        const existing = await pool.query(
            'SELECT * FROM addresses WHERE address_id = $1 AND user_id = $2',
            [id, userId]
        );

        if (existing.rows.length === 0) {
            res.status(404).json({ message: 'Alamat tidak ditemukan' });
            return;
        }

        const current = existing.rows[0];
        const recipientName = req.body.recipient_name ?? current.recipient_name;
        const phone = req.body.phone ?? current.phone;
        const fullAddress = req.body.full_address ?? current.full_address;

        const result = await pool.query(
            `UPDATE addresses
       SET recipient_name = $1, phone = $2, full_address = $3
       WHERE address_id = $4 AND user_id = $5
       RETURNING *`,
            [recipientName, phone, fullAddress, id, userId]
        );

        res.status(200).json({
            message: 'Alamat berhasil diperbarui',
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error updateAddress:', error);
        res.status(500).json({ message: 'Gagal memperbarui alamat' });
    }
};

export const deleteAddress = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;

        const result = await pool.query(
            'DELETE FROM addresses WHERE address_id = $1 AND user_id = $2 RETURNING *',
            [id, userId]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Alamat tidak ditemukan' });
            return;
        }

        res.status(200).json({ message: 'Alamat berhasil dihapus' });
    } catch (error) {
        console.error('Error deleteAddress:', error);
        res.status(500).json({ message: 'Gagal menghapus alamat' });
    }
};