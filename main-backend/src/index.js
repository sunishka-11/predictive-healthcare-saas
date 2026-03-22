const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
require('dotenv').config();

const app = express();

// Middleware: Allows JSON parsing and cross-origin requests
app.use(cors());
app.use(express.json());

// ==========================================
// IMPORT AND USE YOUR ROUTES HERE
// ==========================================
// Auth routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Patient routes (Protected by Middleware)
const patientRoutes = require('./routes/patients');
app.use('/api/patients', patientRoutes);

// ==========================================

// A simple route to test our database connection
app.get('/api/health', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ 
            status: 'Success', 
            message: 'Backend is talking to the Database!', 
            db_time: result.rows[0].now 
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Database connection failed' });
    }
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Main Backend Server is running on port ${PORT}`);
});