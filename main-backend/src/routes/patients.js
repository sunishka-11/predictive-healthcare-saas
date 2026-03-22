const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth'); // Import the bouncer

const router = express.Router();

// ==========================================
// GET: Fetch all patients for the logged-in Clinic
// ==========================================
// Notice how we put authMiddleware right in the middle!
router.get('/', authMiddleware, async (req, res) => {
    try {
        // MULTI-TENANCY IN ACTION: We strictly filter by the user's tenantId
        const patientsResult = await pool.query(
            'SELECT id, first_name, last_name, date_of_birth FROM patients WHERE tenant_id = $1 ORDER BY created_at DESC',
            [req.user.tenantId]
        );
        
        res.json(patientsResult.rows);
    } catch (err) {
        console.error("Fetch Patients Error:", err.message);
        res.status(500).json({ error: "Server error while fetching patients" });
    }
});

// ==========================================
// POST: Add a new patient to the Clinic
// ==========================================
router.post('/', authMiddleware, async (req, res) => {
    const { firstName, lastName, dateOfBirth, medicalHistory } = req.body;

    try {
        // We automatically inject the req.user.tenantId so the patient is locked to this clinic
        const newPatient = await pool.query(
            'INSERT INTO patients (tenant_id, first_name, last_name, date_of_birth, medical_history) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [req.user.tenantId, firstName, lastName, dateOfBirth, medicalHistory]
        );

        res.status(201).json({
            message: "Patient added successfully",
            patient: newPatient.rows[0]
        });
    } catch (err) {
        console.error("Add Patient Error:", err.message);
        res.status(500).json({ error: "Server error while adding patient" });
    }
});
// ==========================================
// POST: Run a health risk assessment for a specific patient
// ==========================================
router.post('/:id/risk-assessment', authMiddleware, async (req, res) => {
    const patientId = req.params.id;
    
    // We expect the doctor to send the current vitals in the request
    const { systolic_bp, diastolic_bp, cholesterol_mg } = req.body;

    try {
        // 1. SECURITY: Verify the patient actually belongs to this logged-in clinic
        const patientResult = await pool.query(
            'SELECT date_of_birth FROM patients WHERE id = $1 AND tenant_id = $2',
            [patientId, req.user.tenantId]
        );

        if (patientResult.rows.length === 0) {
            return res.status(404).json({ error: "Patient not found or unauthorized" });
        }

        const patient = patientResult.rows[0];

        // 2. LOGIC: Calculate the patient's exact age from their Date of Birth
        const dob = new Date(patient.date_of_birth);
        const ageDiffMs = Date.now() - dob.getTime();
        const ageDate = new Date(ageDiffMs); 
        const age = Math.abs(ageDate.getUTCFullYear() - 1970);

        // 3. PREPARE: Build the exact JSON structure the Python API expects
        const mlPayload = {
            age: age,
            systolic_bp: systolic_bp,
            diastolic_bp: diastolic_bp,
            cholesterol_mg: cholesterol_mg
        };

        // 4. MICROSERVICE COMMUNICATION: Send data to the Python FastAPI server
        const mlResponse = await fetch('http://127.0.0.1:8000/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(mlPayload)
        });

        if (!mlResponse.ok) {
            throw new Error("Python ML Service failed to process request");
        }

        const prediction = await mlResponse.json();

        // 5. Return the combined results to the frontend
        res.json({
            message: "Risk assessment complete",
            patient_id: patientId,
            assessment: prediction
        });

    } catch (err) {
        console.error("Risk Assessment Error:", err.message);
        res.status(500).json({ error: "Server error during risk assessment" });
    }
});

module.exports = router;