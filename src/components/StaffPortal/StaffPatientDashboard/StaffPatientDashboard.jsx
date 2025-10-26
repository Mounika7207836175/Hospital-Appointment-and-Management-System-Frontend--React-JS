import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import StaffNavbar from '../StaffNavbar/StaffNavbar';
import './StaffPatientDashboard.css';
import InternalLayout from '../../Layout/InternalLayout';

function PatientDashboard() {
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      alert("No token found. Please login.");
      navigate('/sign-in');
      return;
    }

    try {
      const decoded = jwtDecode(token);
      if (decoded.exp * 1000 < Date.now()) {
        alert("Session expired. Please login again.");
        navigate('/sign-in');
        return;
      }
    } catch (err) {
      console.error("Invalid token:", err);
      alert("Invalid session. Please login again.");
      navigate('/sign-in');
      return;
    }

    axios.get('https://localhost:7243/api/Patients', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
    .then(response => {
      setPatients(response.data);
    })
    .catch(error => {
      console.error("Error fetching patients:", error);
      if (error.response?.status === 401) {
        alert("Unauthorized access. Please login again.");
        navigate('/sign-in');
      }
    });
  }, [navigate]);

  const filteredPatients = patients.filter(patient =>
    `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.patientId?.toString().includes(searchTerm.toLowerCase()) ||
    patient.phone?.includes(searchTerm)
  );

  return (
    <InternalLayout>
      <StaffNavbar />
      <div className="dashboard-container">
        <div className="header-section">
          <div className="header-text">
            <h2>Patient Management</h2>
            <p>Register and manage patient information.</p>
          </div>
          <button className="register-btn-top" onClick={() => navigate('/register-page')}>
            Register New Patient
          </button>
        </div>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search patients by name, ID, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="patient-list">
          {filteredPatients.map((patient) => (
            <div key={patient.patientId} className="patient-card">
              <div className="avatar-icon">
                <User size={40} color="#666" />
              </div>
              <div className="patient-details">
                <h3>{patient.firstName} {patient.lastName}</h3>
                <p><strong>ID:</strong> {patient.patientId}</p>
                <p><strong>Phone:</strong> {patient.phone}</p>
                <p><strong>Email:</strong> {patient.email}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </InternalLayout>
  );
}

export default PatientDashboard;