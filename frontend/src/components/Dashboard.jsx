import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Dashboard() {
  const [patients, setPatients] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitals, setVitals] = useState({ systolic_bp: 120, diastolic_bp: 80, cholesterol_mg: 200 });
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newPatient, setNewPatient] = useState({ firstName: '', lastName: '', dateOfBirth: '', medicalHistory: '' });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }
    fetchPatients(token);
  }, [navigate]);

  const fetchPatients = async (token) => {
    try {
      const response = await axios.get('http://localhost:5000/api/patients', { headers: { Authorization: `Bearer ${token}` } });
      setPatients(response.data);
    } catch (err) {
      setError('Session expired.');
      localStorage.removeItem('token');
      navigate('/login');
    }
  };

  const openAssessment = (patient) => {
    setSelectedPatient(patient);
    setAssessmentResult(null); 
    setVitals({ systolic_bp: 120, diastolic_bp: 80, cholesterol_mg: 200 }); 
    setShowAddForm(false);
  };

  const runAIModel = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAssessmentResult(null);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`http://localhost:5000/api/patients/${selectedPatient.id}/risk-assessment`, vitals, { headers: { Authorization: `Bearer ${token}` } });
      setAssessmentResult(response.data.assessment);
    } catch (err) {
      alert('Failed to run assessment.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/patients', newPatient, { headers: { Authorization: `Bearer ${token}` } });
      setNewPatient({ firstName: '', lastName: '', dateOfBirth: '', medicalHistory: '' });
      setShowAddForm(false);
      fetchPatients(token);
    } catch (err) { alert('Failed to add patient.'); }
  };

  return (
    <div className="container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2 style={{ marginBottom: '4px' }}>Clinical Overview</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem' }}>Manage patients and run predictive diagnostics.</p>
        </div>
        <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} className="btn-danger">
          Secure Logout
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', marginBottom: '15px' }}>{error}</div>}

      {/* AI Assessment Panel */}
      {selectedPatient && (
        <div className="card" style={{ marginBottom: '24px', borderTop: '3px solid var(--accent)' }}>
          <h3 style={{ marginBottom: '20px' }}>Diagnostic Engine: {selectedPatient.first_name} {selectedPatient.last_name}</h3>
          
          <form onSubmit={runAIModel} style={{ display: 'flex', gap: '20px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ width: '120px' }}><label>Systolic BP</label><input type="number" value={vitals.systolic_bp} onChange={e => setVitals({...vitals, systolic_bp: parseInt(e.target.value)})} required /></div>
            <div style={{ width: '120px' }}><label>Diastolic BP</label><input type="number" value={vitals.diastolic_bp} onChange={e => setVitals({...vitals, diastolic_bp: parseInt(e.target.value)})} required /></div>
            <div style={{ width: '140px' }}><label>Cholesterol (mg)</label><input type="number" value={vitals.cholesterol_mg} onChange={e => setVitals({...vitals, cholesterol_mg: parseInt(e.target.value)})} required /></div>
            
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Processing...' : 'Run Neural Model'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setSelectedPatient(null)}>Dismiss</button>
          </form>

          {assessmentResult && (
            <div style={{ marginTop: '24px', padding: '16px', backgroundColor: 'var(--bg-main)', borderRadius: '8px', borderLeft: `4px solid ${assessmentResult.risk_level === 'High' ? 'var(--danger)' : 'var(--success)'}` }}>
              <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-main)' }}>Diagnostic Result</h4>
              <div style={{ display: 'flex', gap: '30px' }}>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>Risk Classification: <strong style={{ color: assessmentResult.risk_level === 'High' ? 'var(--danger)' : 'var(--success)', fontSize: '1.1rem' }}>{assessmentResult.risk_level}</strong></p>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>Confidence Probability: <strong style={{ color: 'var(--text-main)' }}>{(assessmentResult.risk_score * 100).toFixed(1)}%</strong></p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Patient Form */}
      {showAddForm && (
        <div className="card" style={{ marginBottom: '24px', borderTop: '3px solid var(--success)' }}>
          <h3 style={{ marginBottom: '20px' }}>Register New Patient</h3>
          <form onSubmit={handleAddPatient} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', gap: '20px' }}>
              <div style={{ flex: 1 }}><label>First Name</label><input type="text" value={newPatient.firstName} onChange={e => setNewPatient({...newPatient, firstName: e.target.value})} required /></div>
              <div style={{ flex: 1 }}><label>Last Name</label><input type="text" value={newPatient.lastName} onChange={e => setNewPatient({...newPatient, lastName: e.target.value})} required /></div>
              <div style={{ flex: 1 }}><label>Date of Birth</label><input type="date" value={newPatient.dateOfBirth} onChange={e => setNewPatient({...newPatient, dateOfBirth: e.target.value})} required /></div>
            </div>
            <div>
              <label>Medical History</label>
              <textarea value={newPatient.medicalHistory} onChange={e => setNewPatient({...newPatient, medicalHistory: e.target.value})} required style={{ minHeight: '80px' }} />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" className="btn-success">Save Record</button>
              <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Patient Database Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0 }}>Active Registry</h3>
          <button onClick={() => { setShowAddForm(true); setSelectedPatient(null); }} className="btn-primary">
            + New Patient
          </button>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>Date of Birth</th>
                <th>Patient ID</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.length === 0 ? (
                <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No records found in the database.</td></tr>
              ) : (
                patients.map(patient => (
                  <tr key={patient.id}>
                    <td style={{ fontWeight: 500 }}>{patient.last_name}, {patient.first_name}</td>
                    <td>{new Date(patient.date_of_birth).toLocaleDateString()}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{patient.id.substring(0, 8)}...</td>
                    <td style={{ textAlign: 'right' }}>
                      <button onClick={() => openAssessment(patient)} className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                        Run Diagnostics
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;