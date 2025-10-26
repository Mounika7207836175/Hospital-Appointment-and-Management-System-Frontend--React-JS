import React, { useState, useEffect } from 'react';
import './AppointmentBooking.css';
import { Plus, User } from 'lucide-react';
import AppointmentModal from './AppointmentModal';
import StaffNavbar from '../StaffNavbar/StaffNavbar';
import InternalLayout from '../../Layout/InternalLayout';

const AppointmentLayout = () => {
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await fetch('https://localhost:7243/api/Appointment');
        const data = await res.json();

        const enrichedAppointments = await Promise.all(
          data.map(async (appt) => {
            const [patientRes, doctorRes] = await Promise.all([
              fetch(`https://localhost:7243/api/Patients/getById/${appt.patient_Id}`),
              fetch(`https://localhost:7243/api/Doctors/${appt.doctor_Id}`)
            ]);

            const patient = await patientRes.json();
            const doctor = await doctorRes.json();

            return {
              ...appt,
              appointmentDate: appt.appointment_Date?.split('T')[0] || 'N/A',
              patientName: `${patient.firstName} ${patient.lastName}`,
              doctorName: `${doctor.firstName} ${doctor.lastName}`
            };
          })
        );

        setAppointments(enrichedAppointments);
      } catch (err) {
        console.error('Error fetching appointments or related data:', err);
      }
    };

    fetchAppointments();
  }, [showModal]);

  const filteredAppointments = appointments.filter(appt =>
    appt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    appt.doctorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    appt.appointmentDate?.includes(searchTerm)
  );

  return (
    <InternalLayout>
      <StaffNavbar />
      <div className="dashboard-container">
        <div className="header-section">
          <div className="header-text">
            <h2>Appointment Management</h2>
            <p>Book and manage patient appointments</p>
          </div>
          <button className="register-btn-top" onClick={() => setShowModal(true)}>
            <Plus size={18} style={{ marginRight: '6px' }} />
            Book New Appointment
          </button>
        </div>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search appointments by patient, doctor, or date..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="patient-list">
          {filteredAppointments.map((appt) => (
            <div key={appt.appointment_Id} className="patient-card">
              <div className="avatar-icon">
                <User size={40} color="#666" />
              </div>
              <div className="patient-details">
                <h3>{appt.patientName}</h3>
                <p><strong>Doctor:</strong> {appt.doctorName}</p>
                <p><strong>Date:</strong> {appt.appointmentDate}</p>
                <p><strong>Time Slot ID:</strong> {appt.time_Slot_Id}</p>
                <p><strong>Status:</strong> <span className={`status ${appt.status}`}>{appt.status}</span></p>
              </div>
            </div>
          ))}
        </div>

        {showModal && <AppointmentModal onClose={() => setShowModal(false)} />}
      </div>
    </InternalLayout>
  );
};

export default AppointmentLayout;