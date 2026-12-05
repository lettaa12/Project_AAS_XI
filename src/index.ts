import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import cors from 'cors';
import { pool } from './config/database.js';
import authRoutes from './routes/auth.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import addressRoutes from './routes/address.routes.js';
import transactionRoutes from './routes/transaction.routes.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routing API Floria
app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/transactions', transactionRoutes);

app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Floria Backend API is running successfully with TypeScript!' });
});

app.get('/health/db', async (_req: Request, res: Response) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ status: 'ok', dbTime: result.rows[0]?.now });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'DB connection error';
        res.status(500).json({ status: 'error', message });
    }
});

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server Floria berjalan di http://localhost:${PORT}`);
    });
}

export default app;