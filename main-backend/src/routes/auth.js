const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// ==========================================
// POST: Register a new Tenant (Clinic) and Admin
// ==========================================
router.post('/register', async (req, res) => {
    const { clinicName, email, password } = req.body;

    try {
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        await pool.query('BEGIN');

        const tenantResult = await pool.query(
            'INSERT INTO tenants (name) VALUES ($1) RETURNING id',
            [clinicName]
        );
        const tenantId = tenantResult.rows[0].id;

        const userResult = await pool.query(
            'INSERT INTO users (tenant_id, role, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, email, role',
            [tenantId, 'admin', email, hashedPassword]
        );

        await pool.query('COMMIT');

        res.status(201).json({ 
            message: "Clinic and Admin registered successfully!",
            user: userResult.rows[0]
        });

    } catch (err) {
        await pool.query('ROLLBACK');
        console.error("Registration Error:", err.message);
        res.status(500).json({ error: "Server error during registration" });
    }
});

// ==========================================
// POST: Login a user and return a JWT
// ==========================================
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // 1. Check if the user exists in the database
        const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const user = userResult.rows[0];

        // 2. Compare the provided password with the hashed password in the database
        const isMatch = await bcrypt.compare(password, user.password_hash);
        
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // 3. Generate the JWT Payload (This holds the Multi-Tenancy context!)
        const payload = {
            userId: user.id,
            tenantId: user.tenant_id,
            role: user.role
        };

        // 4. Sign the token using your secret key from the .env file
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

        // 5. Send the token back to the user
        res.json({
            message: "Login successful!",
            token: token
        });

    } catch (err) {
        console.error("Login Error:", err.message);
        res.status(500).json({ error: "Server error during login" });
    }
});

module.exports = router;