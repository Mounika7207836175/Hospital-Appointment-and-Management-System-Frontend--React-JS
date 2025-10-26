import React, { useState, useEffect } from 'react';
import { Plus, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
 
import StaffNavbar from '../StaffNavbar/StaffNavbar.jsx';
import './MedicalRecords.css';
import { uploadMedicalHistory, fetchMedicalRecords } from './MedicalRecordsService.jsx';
import { fetchPatients } from './patientService.jsx';
import InternalLayout from '../../Layout/InternalLayout.jsx';
 
function MedicalRecords() {
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(1);
  const [recordSearchTerm, setRecordSearchTerm] = useState('');
  const [newRecord, setNewRecord] = useState({
    patient: '',
    description: '',
    doctor: '',
    pdfFile: null,
    pdfFileName: '',
  });
 
  const navigate = useNavigate();
 
  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);
 
  // Local mapping of patientId to patientName
  const getPatientNameByIdLocal = (id) => {
    const patient = patients.find(p => p.patientId === id);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Unknown';
  };
 
  // Filter records by patient name
  const filteredRecords = records.filter(record =>
    getPatientNameByIdLocal(record.patientId)
      .toLowerCase()
      .includes(recordSearchTerm.toLowerCase())
  );
 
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
 
    fetchPatients()
      .then((res) => setPatients(res.data))
      .catch((err) => {
        console.error('Failed to fetch patients:', err);
        alert('Unable to load patient list.');
      });
 
    fetchMedicalRecords()
      .then((res) => {
        console.log('Fetched records:', res.data);
        setRecords(res.data);
      })
      .catch((err) => {
        console.error('Failed to fetch medical records:', err);
        alert('Unable to load medical records.');
      });
  }, [navigate]);
 
  const handleInputChange = (e) => {
    setNewRecord({ ...newRecord, [e.target.name]: e.target.value });
  };
 
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setNewRecord({
      ...newRecord,
      pdfFile: file,
      pdfFileName: file ? file.name : '',
    });
  };
 
  const resetForm = () => {
    setNewRecord({
      patient: '',
      description: '',
      doctor: '',
      pdfFile: null,
      pdfFileName: '',
    });
    setStep(1);
    setShowModal(false);
  };
 
  const handleAddRecord = async () => {
    const { patient, description, doctor, pdfFile } = newRecord;
 
    if (patient && description && doctor) {
      const formData = new FormData();
      formData.append('PatientId', patient);
      formData.append('Diagnosis', description);
      formData.append('DateOfVisit', new Date().toISOString().split('T')[0]);
      if (pdfFile) formData.append('TreatmentFile', pdfFile);
 
      try {
        await uploadMedicalHistory(formData);
        const updatedRecords = await fetchMedicalRecords();
 
        const latestRecord = updatedRecords.data.reduce((latest, current) =>
          !latest || current.historyId > latest.historyId ? current : latest,
          null
        );
 
        if (latestRecord) {
          latestRecord.doctorName = doctor;
        }
 
        const otherRecords = updatedRecords.data.filter(r => r.historyId !== latestRecord.historyId);
        setRecords([latestRecord, ...otherRecords]);
        resetForm();
      } catch (error) {
        console.error('Upload failed:', error);
        alert('Failed to upload medical record.');
      }
    } else {
      alert('Please complete all required fields.');
    }
  };
 
  const renderStep1 = () => (
    <>
      <div className="form-group">
        <label>Select Patient</label>
        <select
          name="patient"
          value={newRecord.patient}
          onChange={handleInputChange}
          className="modal-select-input"
        >
          <option value="">Choose patient</option>
          {patients.map((p) => (
            <option key={p.patientId} value={p.patientId}>
              {p.firstName} {p.lastName}
            </option>
          ))}
        </select>
      </div>
 
      <div className="modal-actions modal-actions-step">
        <button className="modal-cancel-btn" onClick={resetForm}>Cancel</button>
        <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.patient}>Next</button>
      </div>
    </>
  );
 
  const renderStep2 = () => (
    <>
      <div className="form-group">
        <label>Doctor Name</label>
        <input
          type="text"
          name="doctor"
          placeholder="Doctor name"
          value={newRecord.doctor}
          onChange={handleInputChange}
          className="modal-text-input"
        />
      </div>
 
      <div className="modal-actions modal-actions-step">
        <button className="modal-back-btn" onClick={prevStep}>Back</button>
        <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.doctor}>Next</button>
      </div>
    </>
  );
 
  const renderStep3 = () => (
    <>
      <div className="form-group">
        <label>Description</label>
        <textarea
          name="description"
          placeholder="Enter detailed description"
          value={newRecord.description}
          onChange={handleInputChange}
          className="modal-textarea-input"
        />
      </div>
 
      <div className="modal-actions modal-actions-step">
        <button className="modal-back-btn" onClick={prevStep}>Back</button>
        <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.description}>Next</button>
      </div>
    </>
  );
 
  const renderStep4 = () => (
    <>
      <div className="form-group">
        <label>Upload Supporting Document (PDF - Optional)</label>
        <div className="file-upload-container">
          <input
            type="file"
            name="pdfFile"
            id="pdfFile"
            accept=".pdf"
            onChange={handleFileChange}
            className="file-input-hidden"
          />
          <label htmlFor="pdfFile" className="file-upload-label">
            <Upload size={18} />
            {newRecord.pdfFileName || 'Choose PDF file'}
          </label>
        </div>
        {newRecord.pdfFileName && (
          <span className="file-name-display">
            File selected: <strong>{newRecord.pdfFileName}</strong>
          </span>
        )}
      </div>
 
      <div className="modal-actions">
        <button className="modal-back-btn" onClick={prevStep}>Back</button>
        <button className="modal-add-btn" onClick={handleAddRecord}>
          <Plus size={14} /> Add Record
        </button>
      </div>
    </>
  );
 
  return (
    <InternalLayout>
      <StaffNavbar />
 
      <div className="records-container">
        <div className="records-header">
          <div className="header-text">
            <h2>Medical Records</h2>
            <p>Manage patient medical history and records.</p>
          </div>
          <button className="add-record-btn" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Add Medical Record
          </button>
        </div>
 
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search medical records by patient name..."
            value={recordSearchTerm}
            onChange={(e) => setRecordSearchTerm(e.target.value)}
          />
        </div>
 
        <div className="record-list">
          {filteredRecords.length > 0 ? (
            filteredRecords.map((record, index) => (
              <div key={record.historyId || `${record.patientId}-${index}`} className="record-card">
                <div className="record-info">
                  <h3>Record #{record.historyId ?? 'N/A'}</h3>
                  <p><strong>Patient ID:</strong> {record.patientId ?? 'N/A'}</p>
                  <p><strong>Patient Name:</strong> {getPatientNameByIdLocal(record.patientId)}</p>
                  <p><strong>Diagnosis:</strong> {record.diagnosis ?? 'N/A'}</p>
                  <p><strong>Date of Visit:</strong> {record.dateOfVisit ?? 'N/A'}</p>
                  <p>
                    <strong>File:</strong>{' '}
                    <a
                      href={`https://localhost:7243/api/MedicalHistory/patient/${record.patientId}/treatment-file`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View PDF
                    </a>
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p>No records found.</p>
          )}
        </div>
 
        {showModal && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header-container">
                <h3 className="modal-title">Add Medical Record</h3>
                <p className="modal-subtitle">
                  Step {step} of 4: Add a medical record to a patient's health history.
                </p>
              </div>
 
              <div className="modal-content">
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
                {step === 3 && renderStep3()}
                {step === 4 && renderStep4()}
              </div>
            </div>
          </div>
        )}
      </div>
    </InternalLayout>
  );
}
 
export default MedicalRecords;