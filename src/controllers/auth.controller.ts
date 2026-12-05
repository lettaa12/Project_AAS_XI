import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/database.js';
import { generateToken } from '../utils/jwt.js';

// 1. Register khusus Customer
export const registerCustomer = async (req: Request, res: Response): Promise<void> => {
    try {
        const { username, email, password, phone } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : email;

        // Cek apakah email sudah terdaftar
        const existingUser = await pool.query(
            'SELECT user_id FROM users WHERE LOWER(email) = LOWER($1)',
            [normalizedEmail]
        );
        if (existingUser.rows.length > 0) {
            res.status(400).json({ message: 'Email sudah terdaftar' });
            return;
        }

        // Hash password menggunakan bcrypt
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Simpan ke database dengan role 'customer'
        const newUser = await pool.query(
            `INSERT INTO users (username, email, password_hash, phone, role) 
       VALUES ($1, $2, $3, $4, 'customer') 
       RETURNING user_id, username, email, phone, role, created_at`,
            [username, normalizedEmail, hashedPassword, phone || null]
        );

        res.status(201).json({
            message: 'Registrasi berhasil',
            data: newUser.rows[0],
        });
    } catch (error) {
        console.error('Error register:', error);
        res.status(500).json({ message: 'Gagal melakukan registrasi' });
    }
};

// 2. Login universal (Admin & Customer)
export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim() : email;

        // Cari user berdasarkan email (case-insensitive)
        const userResult = await pool.query(
            'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
            [normalizedEmail]
        );
        if (userResult.rows.length === 0) {
            res.status(401).json({ message: 'Email atau password salah' });
            return;
        }

        const user = userResult.rows[0];
        const passwordHash = user.password_hash ?? user.password;

        if (!passwordHash) {
            console.error('Kolom password_hash tidak ditemukan pada data user:', Object.keys(user));
            res.status(500).json({ message: 'Gagal melakukan login' });
            return;
        }

        // Verifikasi password dengan bcrypt
        const isPasswordValid = await bcrypt.compare(password, passwordHash);
        if (!isPasswordValid) {
            res.status(401).json({ message: 'Email atau password salah' });
            return;
        }

        // Generate JWT Token (menyertakan userId, email, dan role)
        const token = generateToken({
            userId: user.user_id,
            email: user.email,
            role: user.role, // 'admin' atau 'customer'
        });

        res.status(200).json({
            message: 'Login berhasil',
            token,
            user: {
                userId: user.user_id,
                username: user.username,
                name: user.username,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        console.error('Error login:', error);
        res.status(500).json({ message: 'Gagal melakukan login' });
    }
};

// 3. Ambil profil user yang sedang login
export const getMe = async (req: Request, res: Response): Promise<void> => {
    try {
        const authUser = (req as any).user;
        const userId = authUser?.userId ?? authUser?.user_id ?? authUser?.id;

        if (!userId) {
            res.status(401).json({ message: 'Token tidak valid' });
            return;
        }

        const result = await pool.query(
            `SELECT user_id, username, email, phone, role, created_at
             FROM users
             WHERE user_id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'User tidak ditemukan' });
            return;
        }

        res.status(200).json({
            data: result.rows[0],
        });
    } catch (error) {
        console.error('Error getMe:', error);
        res.status(500).json({ message: 'Gagal memuat profil user' });
    }
};