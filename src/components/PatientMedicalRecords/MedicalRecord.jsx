// import { useState, useEffect } from 'react';
// import { Plus, Upload } from 'lucide-react';
// import { useNavigate } from 'react-router-dom';
// import { jwtDecode } from 'jwt-decode';
// import './MedicalRecord.css';
// import { uploadMedicalHistory, fetchMedicalRecords } from '../StaffPortal/MedicalRecords/MedicalRecordsService.jsx';
// import { fetchLoggedInPatient } from '../../api/PatientApi.js'
// import PatientNavbar from '../PatientPortal/PatientNavbar.jsx';

// function MedicalRecord() {
//   const [records, setRecords] = useState([]);
//   const [patient, setPatient] = useState(null);
//   const [showModal, setShowModal] = useState(false);
//   const [step, setStep] = useState(1);
//   const [newRecord, setNewRecord] = useState({
//     description: '',
//     doctor: '',
//     pdfFile: null,
//     pdfFileName: '',
//   });

//   const navigate = useNavigate();
//   const nextStep = () => setStep((prev) => prev + 1);
//   const prevStep = () => setStep((prev) => prev - 1);

// //   useEffect(() => {
// //     const token = localStorage.getItem('token');
// //     if (!token) {
// //       alert("No token found. Please login.");
// //       navigate('/sign-in');
// //       return;
// //     }

// //     try {
// //       const decoded = jwtDecode(token);
// //       if (decoded.exp * 1000 < Date.now()) {
// //         alert("Session expired. Please login again.");
// //         navigate('/sign-in');
// //         return;
// //       }
// //     } catch (err) {
// //       console.error("Invalid token:", err);
// //       alert("Invalid session. Please login again.");
// //       navigate('/sign-in');
// //       return;
// //     }

// //     fetchLoggedInPatient()
// //       .then((data) => {
// //         setPatient(data);
// //         localStorage.setItem('patientId', data.id);
// //         fetchMedicalRecords()
// //           .then((res) => {
// //             const filtered = res.data.filter(record => record.patientId === data.id);
// //             setRecords(filtered);
// //           })
// //           .catch((err) => {
// //             console.error('Failed to fetch medical records:', err);
// //             alert('Unable to load medical records.');
// //           });
// //       })
// //       .catch((err) => {
// //         console.error('Failed to fetch patient:', err);
// //         alert('Unable to load patient details.');
// //       });
// //   }, [navigate]);
// useEffect(() => {
//   const token = localStorage.getItem('token');
//   if (!token) {
//     alert("No token found. Please login.");
//     navigate('/sign-in');
//     return;
//   }

//   try {
//     const decoded = jwtDecode(token);
//     if (decoded.exp * 1000 < Date.now()) {
//       alert("Session expired. Please login again.");
//       navigate('/sign-in');
//       return;
//     }
//   } catch (err) {
//     console.error("Invalid token:", err);
//     alert("Invalid session. Please login again.");
//     navigate('/sign-in');
//     return;
//   }

//   const storedPatientId = localStorage.getItem('patientId');
//   if (storedPatientId) {
//     fetchMedicalRecords()
//       .then((res) => {
//         const filtered = res.data.filter(record => record.patientId === parseInt(storedPatientId));
//         setRecords(filtered);
//       })
//       .catch((err) => {
//         console.error('Failed to fetch medical records:', err);
//         alert('Unable to load medical records.');
//       });
//   } else {
//     fetchLoggedInPatient()
//       .then((data) => {
//         setPatient(data);
//         localStorage.setItem('patientId', data.id);
//         fetchMedicalRecords()
//           .then((res) => {
//             const filtered = res.data.filter(record => record.patientId === data.id);
//             setRecords(filtered);
//           })
//           .catch((err) => {
//             console.error('Failed to fetch medical records:', err);
//             alert('Unable to load medical records.');
//           });
//       })
//       .catch((err) => {
//         console.error('Failed to fetch patient:', err);
//         alert('Unable to load patient details.');
//       });
//   }
// }, [navigate]);

//   const handleInputChange = (e) => {
//     setNewRecord({ ...newRecord, [e.target.name]: e.target.value });
//   };

//   const handleFileChange = (e) => {
//     const file = e.target.files[0];
//     setNewRecord({
//       ...newRecord,
//       pdfFile: file,
//       pdfFileName: file ? file.name : '',
//     });
//   };

//   const resetForm = () => {
//     setNewRecord({
//       description: '',
//       doctor: '',
//       pdfFile: null,
//       pdfFileName: '',
//     });
//     setStep(1);
//     setShowModal(false);
//   };

//   const handleAddRecord = async () => {
//     const { description, doctor, pdfFile } = newRecord;
//     console.log({ description, doctor, patientId: patient?.id });
//     if (description && doctor && patient?.id) {
//       const formData = new FormData();
//       formData.append('PatientId', patient.id);
//       formData.append('Diagnosis', description);
//       formData.append('DateOfVisit', new Date().toISOString().split('T')[0]);
//       if (pdfFile) formData.append('TreatmentFile', pdfFile);

//       try {
//         await uploadMedicalHistory(formData);
//         const updatedRecords = await fetchMedicalRecords();
//         const filtered = updatedRecords.data.filter(record => record.patientId === patient.id);
//         setRecords(filtered);
//         resetForm();
//       } catch (error) {
//         console.error('Upload failed:', error);
//         alert('Failed to upload medical record.');
//       }
//     } else {
//       alert('Please complete all required fields.');
//     }
//   };

//   return (
//     <>
//       <PatientNavbar />
//       <div className="records-container">
//         <div className="records-header">
//           <div className="header-text">
//             <h2>Your Medical Records</h2>
//             <p>View and manage your personal medical history.</p>
//           </div>
//           <button className="add-record-btn" onClick={() => setShowModal(true)}>
//             <Plus size={16} /> Add Medical Record
//           </button>
//         </div>

//         <div className="record-list">
//           {records.length > 0 ? (
//             records.map((record, index) => (
//               <div key={`${record.historyId}-${index}`} className="record-card">
//                 <div className="record-info">
//                   <h3>Record #{record.historyId ?? 'N/A'}</h3>
//                   <p><strong>Diagnosis:</strong> {record.diagnosis ?? 'N/A'}</p>
//                   <p><strong>Date of Visit:</strong> {record.dateOfVisit ?? 'N/A'}</p>
//                   <p>
//                     <strong>File:</strong>{' '}
//                     <a
//                       href={`https://localhost:7243/api/MedicalHistory/patient/${record.patientId}/treatment-file`}
//                       target="_blank"
//                       rel="noopener noreferrer"
//                     >
//                       View PDF
//                     </a>
//                   </p>
//                 </div>
//               </div>
//             ))
//           ) : (
//             <p>No records found.</p>
//           )}
//         </div>

//         {showModal && (
//           <div className="modal-overlay">
//             <div className="modal">
//               <div className="modal-header-container">
//                 <h3 className="modal-title">Add Medical Record</h3>
//                 <p className="modal-subtitle">
//                   Step {step} of 3: Add a medical record to your health history.
//                 </p>
//               </div>
//               <div className="modal-content">
//                 {step === 1 && (
//                   <div className="form-group">
//                     <label>Doctor Name</label>
//                     <input
//                       type="text"
//                       name="doctor"
//                       placeholder="Doctor name"
//                       value={newRecord.doctor}
//                       onChange={handleInputChange}
//                       className="modal-text-input"
//                     />
//                     <div className="modal-actions">
//                       <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.doctor}>Next</button>
//                     </div>
//                   </div>
//                 )}
//                 {step === 2 && (
//                   <div className="form-group">
//                     <label>Description</label>
//                     <textarea
//                       name="description"
//                       placeholder="Enter detailed description"
//                       value={newRecord.description}
//                       onChange={handleInputChange}
//                       className="modal-textarea-input"
//                     />
//                     <div className="modal-actions">
//                       <button className="modal-back-btn" onClick={prevStep}>Back</button>
//                       <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.description}>Next</button>
//                     </div>
//                   </div>
//                 )}
//                 {step === 3 && (
//                   <div className="form-group">
//                     <label>Upload Supporting Document (PDF - Optional)</label>
//                     <div className="file-upload-container">
//                       <input
//                         type="file"
//                         name="pdfFile"
//                         id="pdfFile"
//                         accept=".pdf"
//                         onChange={handleFileChange}
//                         className="file-input-hidden"
//                       />
//                       <label htmlFor="pdfFile" className="file-upload-label">
//                         <Upload size={18} />
//                         {newRecord.pdfFileName || 'Choose PDF file'}
//                       </label>
//                     </div>
//                     {newRecord.pdfFileName && (
//                       <span className="file-name-display">
//                         File selected: <strong>{newRecord.pdfFileName}</strong>
//                       </span>
//                     )}
//                     <div className="modal-actions">
//                       <button className="modal-back-btn" onClick={prevStep}>Back</button>
//                       <button className="modal-add-btn" onClick={handleAddRecord}>
//                         <Plus size={14} /> Add Record
//                       </button>
//                     </div>
//                   </div>
//                 )}
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </>
//   );
// }

// export default MedicalRecord;

import { useState, useEffect } from 'react';
import { Plus, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import './MedicalRecord.css';
import { uploadMedicalHistory, fetchMedicalRecords } from '../StaffPortal/MedicalRecords/MedicalRecordsService.jsx';
import { fetchLoggedInPatient } from '../../api/PatientApi.js';
import PatientNavbar from '../PatientPortal/PatientNavbar.jsx';

function MedicalRecord() {
  const [records, setRecords] = useState([]);
  const [patient, setPatient] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(1);
  const [newRecord, setNewRecord] = useState({
    description: '',
    doctor: '',
    pdfFile: null,
    pdfFileName: '',
  });

  const navigate = useNavigate();
  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => prev - 1);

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

    const storedPatientId = localStorage.getItem('patientId');
    if (storedPatientId) {
      setPatient({ id: parseInt(storedPatientId) }); // update state from localStorage
      fetchMedicalRecords()
        .then((res) => {
          const filtered = res.data.filter(record => record.patientId === parseInt(storedPatientId));
          setRecords(filtered);
        })
        .catch((err) => {
          console.error('Failed to fetch medical records:', err);
          alert('Unable to load medical records.');
        });
    } else {
      fetchLoggedInPatient()
        .then((data) => {
          setPatient(data);
          localStorage.setItem('patientId', data.id);
          fetchMedicalRecords()
            .then((res) => {
              const filtered = res.data.filter(record => record.patientId === data.id);
              setRecords(filtered);
            })
            .catch((err) => {
              console.error('Failed to fetch medical records:', err);
              alert('Unable to load medical records.');
            });
        })
        .catch((err) => {
          console.error('Failed to fetch patient:', err);
          alert('Unable to load patient details.');
        });
    }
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
      description: '',
      doctor: '',
      pdfFile: null,
      pdfFileName: '',
    });
    setStep(1);
    setShowModal(false);
  };

  const handleAddRecord = async () => {
    const { description, doctor, pdfFile } = newRecord;
    const patientId = patient?.id || localStorage.getItem('patientId');
    console.log({ description, doctor, patientId });

    if (description && doctor && patientId) {
      const formData = new FormData();
      formData.append('PatientId', patientId);
      formData.append('Diagnosis', description);
      formData.append('DateOfVisit', new Date().toISOString().split('T')[0]);
      if (pdfFile) formData.append('TreatmentFile', pdfFile);

      try {
        await uploadMedicalHistory(formData);
        const updatedRecords = await fetchMedicalRecords();
        const filtered = updatedRecords.data.filter(record => record.patientId === parseInt(patientId));
        setRecords(filtered);
        resetForm();
      } catch (error) {
        console.error('Upload failed:', error);
        alert('Failed to upload medical record.');
      }
    } else {
      alert('Please complete all required fields.');
    }
  };

  return (
    <>
      <PatientNavbar />
      <div className="records-container">
        <div className="records-header">
          <div className="header-text">
            <h2>Your Medical Records</h2>
            <p>View and manage your personal medical history.</p>
          </div>
          <button className="add-record-btn" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Add Medical Record
          </button>
        </div>
        <div className="record-list">
          {records.length > 0 ? (
            records.map((record, index) => (
              <div key={`${record.historyId}-${index}`} className="record-card">
                <div className="record-info">
                  <h3>Record #{record.historyId ?? 'N/A'}</h3>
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
                <button className="modal-close-btn" onClick={resetForm}>
                    &times;
                </button>
                <p className="modal-subtitle">
                    Step {step} of 3: Add a medical record to your health history.
                </p>
            </div>


              <div className="modal-content">
                {step === 1 && (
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
                    <div className="modal-actions">
                      <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.doctor}>Next</button>
                    </div>
                  </div>
                )}
                {step === 2 && (
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      name="description"
                      placeholder="Enter detailed description"
                      value={newRecord.description}
                      onChange={handleInputChange}
                      className="modal-textarea-input"
                    />
                    <div className="modal-actions">
                      <button className="modal-back-btn" onClick={prevStep}>Back</button>
                      <button className="modal-next-btn" onClick={nextStep} disabled={!newRecord.description}>Next</button>
                    </div>
                  </div>
                )}
                {step === 3 && (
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
                    <div className="modal-actions">
                      <button className="modal-back-btn" onClick={prevStep}>Back</button>
                      <button className="modal-add-btn" onClick={handleAddRecord}>
                        <Plus size={14} /> Add Record
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default MedicalRecord;