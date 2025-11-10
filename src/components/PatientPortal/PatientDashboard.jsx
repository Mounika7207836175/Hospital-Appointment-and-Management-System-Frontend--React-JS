import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, FileText, Plus } from 'lucide-react';
import PatientNavbar from './PatientNavbar';
import InternalLayout from '../Layout/InternalLayout';
import { fetchPatientAppointments } from '../../api/AppointmentApi';
import './PatientDashboard.css';
import axios from 'axios';
 
const getTimeFromSlotId = (slotId) => {
    const slotMap = {
        1: '09:00', 2: '09:30', 3: '10:00', 4: '10:30', 
        5: '11:00', 6: '11:30', 7: '13:00', 8: '13:30', 
        9: '14:00', 10: '14:30', 11:'15:00', 12:'15:30',
        13:'16:00', 14:'16:30', 15:'17:00',16:'17:30'
    };
    return slotMap[slotId] || '00:00';
};
 
const isUpcoming = (appointmentDateString, timeSlotId, status) => {
    if (status === 'Cancelled') return false;
    if (!appointmentDateString || !timeSlotId) return false;
 
    const timeString = getTimeFromSlotId(timeSlotId);
    const appointmentDateTime = new Date(`${appointmentDateString} ${timeString}`);
    const now = new Date();
 
    return appointmentDateTime >= now;
};
 
const PatientDashboard = () => {
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [medicalRecords, setMedicalRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
 
    const handleQuickAction = (path) => {
        navigate(path);
    };
 
    useEffect(() => {
        const loadAppointments = async () => {
            const patientId = localStorage.getItem('patientId');
            if (!patientId) {
                setError("Patient ID missing.");
                setLoading(false);
                return;
            }
 
            try {
                const data = await fetchPatientAppointments(patientId);
                setAppointments(data || []);
            } catch (err) {
                console.error("Error fetching appointments:", err);
                setError("Failed to load dashboard data. Please ensure the API server is running.");
            } finally {
                setLoading(false);
            }
        };
 
        const loadMedicalRecords = async () => {
            const patientId = localStorage.getItem('patientId');
            if (!patientId) return;
 
            try {
                const response = await axios.get(`https://localhost:7243/api/MedicalHistory/patient/${patientId}`);
                setMedicalRecords(response.data || []);
            } catch (err) {
                console.error("Error fetching medical records:", err);
                setMedicalRecords([]);
            }
        };
 
        loadAppointments();
        loadMedicalRecords();
    }, []);
 
    const upcomingCount = appointments.filter(appt =>
        isUpcoming(appt.appointmentDate, appt.time_Slot_Id, appt.status || 'Confirmed')
    ).length;
 
    const cancelledCount = appointments.filter(appt =>
        (appt.status || '').toLowerCase() === 'cancelled'
    ).length;
 
    return (
        <InternalLayout>
            <PatientNavbar navigate={navigate} />
            <div className="patient-dashboard">
                <div className="patient-dashboard-content">
                    {loading ? (
                        <p>Loading dashboard...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : (
                        <>
                            <div className="patient-summary-cards">
                                <div
                                    className="patient-card clickable-card"
                                    onClick={() => handleQuickAction('/patient/appointments')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <Calendar className="patient-icon text-primary" />
                                    <div className="appointment-summary-box">
                                        <p>Total Appointments</p>
                                        <h3>{appointments.length}</h3>
                                        <small>{upcomingCount} upcoming | {cancelledCount} cancelled</small>
                                    </div>
                                </div>
 
                                <div
                                    className="patient-card clickable-card"
                                    onClick={() => handleQuickAction('/patient/medical-records')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <FileText className="patient-icon text-success" />
                                    <div>
                                        <p>Medical Records</p>
                                        <h3>{medicalRecords.length}</h3>
                                        <small>Total records</small>
                                    </div>
                                </div>
                            </div>
 
                            <div className="patient-quick-actions">
                                <h2><Plus className="patient-icon" /> Quick Actions</h2>
                                <div className="patient-actions">
                                    <button
                                        className="patient-action-btn"
                                        onClick={() => handleQuickAction('/patient/book-appointment')}
                                    >
                                        <Calendar className="patient-icon" />
                                        <span>Book Appointment</span>
                                        <small>Schedule with our doctors</small>
                                    </button>
 
                                    <button
                                        className="patient-action-btn"
                                        onClick={() => handleQuickAction('/patient/medical-records')}
                                    >
                                        <FileText className="patient-icon" />
                                        <span>Add Medical Record</span>
                                        <small>Update your health information</small>
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </InternalLayout>
    );
};
 
export default PatientDashboard;