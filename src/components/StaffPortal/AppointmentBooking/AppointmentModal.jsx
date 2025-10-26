import React, { useState, useEffect } from 'react';
import './AppointmentModal.css';
import axios from 'axios';
import {jwtDecode} from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
 
const AppointmentModal = ({ onClose }) => {
  const [step, setStep] = useState(1);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
 
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [appointmentType, setAppointmentType] = useState('Consultation');
  const [complaint, setComplaint] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const formattedDate = dayjs(selectedDate).format('YYYY-MM-DDTHH:mm:ss');
 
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
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setPatients(res.data))
    .catch(err => {
      console.error("Error fetching patients:", err);
      if (err.response?.status === 401) {
        alert("Unauthorized access. Please login again.");
        navigate('/sign-in');
      }
    });
 
    axios.get('https://localhost:7243/api/Doctors', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setDoctors(res.data))
    .catch(err => console.error("Error fetching doctors:", err));
  }, [navigate]);
 
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      const formattedDate = `${selectedDate}T00:00:00`;
 
      axios.get(`https://localhost:7243/api/Appointment/available-timeslots?doctorId=${selectedDoctor.doctorId}&date=${formattedDate}`)
        .then(res => setAvailableSlots(res.data))
        .catch(err => console.error("Error fetching slots:", err));
    }
  }, [selectedDoctor, selectedDate]);
 
  const filteredDoctors = selectedSpecialization
    ? doctors.filter(doc => doc.specialization === selectedSpecialization)
    : doctors;
 
  const handleConfirmBooking = async () => {
    const token = localStorage.getItem('token');
    const payload = {
      doctor_Id: selectedDoctor.doctorId,
      patient_Id: selectedPatient.patientId,
      appointment_Date: `${selectedDate}T00:00:00`,
      time_Slot_Id: selectedSlotId,
      status: "Confirmed",
      doctorName: `${selectedDoctor.firstName} ${selectedDoctor.lastName}`,
      patientName: `${selectedPatient.firstName} ${selectedPatient.lastName}`,
      appointmentType,
      complaint,
      notes
    };
 
    try {
      const response = await axios.post('https://localhost:7243/api/Appointment/create', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
 
      if (response.status === 200 || response.status === 201) {
        alert('Appointment Confirmed!');
        onClose();
      } else {
        alert('Failed to confirm appointment');
      }
    } catch (error) {
      console.error(error);
      alert('Error occurred while booking');
    }
  };
 
 
 
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="close-btn" onClick={onClose}>×</button>
 
        {step === 1 && (
          <>
            <h2>Select Patient</h2>
            {patients.map(patient => (
              <div key={patient.patientId} className="card" onClick={() => { setSelectedPatient(patient); setStep(2); }}>
                <h3>{patient.firstName} {patient.lastName}</h3>
                <p>ID: {patient.patientId}</p>
                <p>Phone: {patient.phone}</p>
                <p>Email: {patient.email}</p>
              </div>
            ))}
          </>
        )}
 
        {step === 2 && (
  <>
    <h2>Choose Doctor</h2>
    <select value={selectedSpecialization} onChange={e => setSelectedSpecialization(e.target.value)}>
      <option value="">Filter by Specialization</option>
      {[...new Set(doctors.map(doc => doc.specialization))].map(spec => (
        <option key={spec} value={spec}>{spec}</option>
      ))}
    </select>
 
    {filteredDoctors.map(doc => (
      <div key={doc.doctorId} className="card" onClick={() => { setSelectedDoctor(doc); setStep(3); }}>
        <h3>{doc.firstName} {doc.lastName}</h3>
        <p><strong>Email:</strong> {doc.email}</p>
        <p><strong>Phone:</strong> {doc.phone}</p>
        <p><strong>Specialization:</strong> {doc.specialization}</p>
        <p><strong>Registered:</strong> {doc.yearOfRegistration ? doc.yearOfRegistration : 'N/A'}</p>
      </div>
    ))}
  </>
)}
 
      {step === 3 && selectedDoctor && (
  <>
    <h2>Select Date & Time Slot</h2>
 
    <label>Select Date:</label>
    <input
      type="date"
      value={selectedDate}
      onChange={(e) => setSelectedDate(e.target.value)}
    />
 
    <div className="slots-container">
      {availableSlots.map(slot => {
        let start, end;
 
        // Case 1: If slot times are strings like "10:30"
        if (typeof slot.start_Time === 'string' && typeof slot.end_Time === 'string') {
          start = dayjs(`${selectedDate}T${slot.start_Time}`);
          end = dayjs(`${selectedDate}T${slot.end_Time}`);
        }
 
        // Case 2: If slot times are objects with hours and minutes
        else if (
          slot.start_Time?.hours !== undefined && slot.start_Time?.minutes !== undefined &&
          slot.end_Time?.hours !== undefined && slot.end_Time?.minutes !== undefined
        ) {
          start = dayjs().startOf('day').add(slot.start_Time.hours, 'hour').add(slot.start_Time.minutes, 'minute');
          end = dayjs().startOf('day').add(slot.end_Time.hours, 'hour').add(slot.end_Time.minutes, 'minute');
        }
 
        // Validate parsed dates
        if (!start?.isValid() || !end?.isValid()) return null;
 
        const label = `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`;
 
        return (
          <button
            key={slot.time_Slot_Id}
            className={`slot-btn ${selectedSlotId === slot.time_Slot_Id ? 'selected' : ''}`}
            onClick={() => setSelectedSlotId(slot.time_Slot_Id)}
          >
            {label}
          </button>
        );
      })}
    </div>
 
    <button
      className="next-btn"
      disabled={!selectedSlotId}
      onClick={() => setStep(4)}
    >
      Next
    </button>
  </>
)}
 
 
        {step === 4 && (
  <>
    <h2>Confirm Booking</h2>
 
    <p><strong>Patient:</strong> {selectedPatient.firstName} {selectedPatient.lastName}</p>
    <p><strong>Doctor:</strong> {selectedDoctor.firstName} {selectedDoctor.lastName}</p>
 
    <p>
      <strong>Time:</strong> {
        (() => {
          const slot = availableSlots.find(s => s.time_Slot_Id === selectedSlotId);
          if (!slot) return 'N/A';
 
          let start, end;
 
          if (typeof slot.start_Time === 'string' && typeof slot.end_Time === 'string') {
            start = dayjs(`${selectedDate}T${slot.start_Time}`);
            end = dayjs(`${selectedDate}T${slot.end_Time}`);
          } else if (
            slot.start_Time?.hours !== undefined && slot.start_Time?.minutes !== undefined &&
            slot.end_Time?.hours !== undefined && slot.end_Time?.minutes !== undefined
          ) {
            start = dayjs().startOf('day').add(slot.start_Time.hours, 'hour').add(slot.start_Time.minutes, 'minute');
            end = dayjs().startOf('day').add(slot.end_Time.hours, 'hour').add(slot.end_Time.minutes, 'minute');
          }
 
          return start?.isValid() && end?.isValid()
            ? `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`
            : 'Invalid Time';
        })()
      }
    </p>
 
    <p><strong>Fee:</strong> ₹{selectedDoctor.specialization === 'General Checkup' ? 1000 : 1500}</p>
 
    <button className="confirm-btn" onClick={handleConfirmBooking}>Confirm Booking</button>
  </>
)}
 
      </div>
    </div>
  );
};
 
export default AppointmentModal;