import React, { useEffect, useState } from 'react';
import './StaffDashboard.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { Users, Calendar, FileText } from 'lucide-react';
import StaffNavbar from '../StaffNavbar/StaffNavbar';

const StaffDashboard = () => {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);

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

    const config = {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };

    axios.get('https://localhost:7243/api/Patients', config)
      .then(res => setPatients(res.data))
      .catch(err => console.error("Patients fetch error:", err));

    axios.get('https://localhost:7243/api/Appointment', config)
      .then(res => {
        const formattedAppointments = res.data.map(appt => ({
          ...appt,
          appointmentDate: appt.appointment_Date?.split('T')[0] || 'N/A'
        }));
        setAppointments(formattedAppointments);
      })
      .catch(err => console.error("Appointments fetch error:", err));

    axios.get('https://localhost:7243/api/MedicalHistory', config)
      .then(res => setMedicalRecords(res.data))
      .catch(err => console.error("Medical records fetch error:", err));
  }, [navigate]);

  const today = new Date().toISOString().split('T')[0];
  const todaysAppointments = appointments.filter(a => a.appointmentDate === today);

  return (
    <>
      <StaffNavbar />
      <div className="dashboard">
        <div className="dashboard-content">
          <div className="summary-cards">
            <div className="card">
              <Users className="icon" />
              <div>
                <p>Total Patients</p>
                <h3>{patients.length}</h3>
                <small>Active patients</small>
              </div>
            </div>
            <div className="card">
              <Calendar className="icon" />
              <div>
                <p>Today's Appointments</p>
                <h3>{todaysAppointments.length > 0 ? todaysAppointments.length : 'No Appointments'}</h3>
                <small>Scheduled today</small>
              </div>
            </div>
            <div className="card">
              <FileText className="icon" />
              <div>
                <p>Medical Records</p>
                <h3>{medicalRecords.length}</h3>
                <small>Total records</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default StaffDashboard;