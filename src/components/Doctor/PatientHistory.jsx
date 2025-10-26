import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { FaUser, FaSearch, FaFilePdf, FaNotesMedical, FaCalendarAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useMedicalHistoryService } from '../../services/useMedicalHistoryService';

// NOTE: Ensure your CSS is linked separately for styling

const HistoryItem = ({ diagnosis, date, patientId, patientName, onDownloadClick }) => (
  <div className="history-item">
    <div className="history-details">
      <p className="diagnosis-text">
        <FaNotesMedical className="icon-detail" /> <strong>Diagnosis:</strong> {diagnosis}
      </p>
      <p className="date-text">
        <FaCalendarAlt className="icon-detail" /> <strong>Date:</strong> {date} (Patient ID: {patientId})
      </p>
    </div>
    <div className="history-actions">
      <button
        className="secondary-btn download-history-btn"
        onClick={() => onDownloadClick(patientId, patientName)}
        title={`Download treatment file for Patient ID ${patientId}`}
      >
        <FaFilePdf /> Download Treatment
      </button>
    </div>
  </div>
);

const PatientHistory = () => {
  const { patientId: patientIdParam } = useParams();
  const patientId = useMemo(() => Number(patientIdParam) || 0, [patientIdParam]);

  const { user } = useAuth();
  const {
    getPatientHistoryDetails,
    getDoctorPatientsHistoryByEmail,
    downloadTreatmentFile,
  } = useMedicalHistoryService();

  const [historyRecords, setHistoryRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const contextName = patientId > 0 
    ? `Patient ID ${patientId}` 
    : 'All Associated Patients';

  // Helper function for robust date formatting
  const formatDate = (dateOnlyStr) => {
    if (!dateOnlyStr) return 'N/A';
    const parts = String(dateOnlyStr).split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return isNaN(d.getTime()) ? dateOnlyStr : d.toLocaleDateString();
    }
    const d = new Date(dateOnlyStr);
    return isNaN(d.getTime()) ? String(dateOnlyStr) : d.toLocaleDateString();
  };


  // 🔥 Combined useEffect to prevent infinite loops and resource errors
  useEffect(() => {
    let alive = true;
    
    const loadData = async () => {
      setLoading(true);
      setError(null);

      if (!user || !user.email) {
        setError('Doctor email missing in session. Please re-login.');
        setLoading(false);
        return;
      }

      try {
        // --- STEP 1: Load Allowed Patients List & Filter Invalid IDs (NaN FIX) ---
        const patientList = await getDoctorPatientsHistoryByEmail(user.email);
        
        // Using both PascalCase and camelCase for PatientId for maximum robustness
        const allowedPatientIds = new Set(
          (Array.isArray(patientList) ? patientList : [])
            .map((x) => Number(x.PatientId || x.patientId)) 
            .filter(id => !isNaN(id) && id > 0) // Filters out NaN and invalid IDs
        );

        if (!alive) return;


        // --- STEP 2: Fetch History Records ---
        let rawData = [];

        if (patientId > 0) {
          // Case 1: Single patient history
          if (!allowedPatientIds.has(patientId)) {
            setError('Access Denied: This patient is not associated with your appointments.');
            setHistoryRecords([]);
            setLoading(false);
            return;
          }
          const data = await getPatientHistoryDetails(patientId);
          rawData = Array.isArray(data) ? data : (data ? [data] : []);
        } else {
          // Case 2: All associated patients' history
          if (allowedPatientIds.size === 0) {
            rawData = [];
          } else {
            const fetchPromises = Array.from(allowedPatientIds).map(id => 
              getPatientHistoryDetails(id)
                .catch(err => {
                  console.warn(`Skipping patient ID ${id} due to fetch error:`, err.message);
                  return []; 
                })
            );
            const allResults = await Promise.all(fetchPromises);
            rawData = allResults.flat().flatMap(item => Array.isArray(item) ? item : (item ? [item] : []));
          }
        }

        // --- STEP 3: Process and Set Records (CAMELCASE FIX APPLIED HERE) ---
        if (alive) {
          const normalized = rawData.map((r) => ({
            // FIX: Mapping camelCase properties from API (e.g., r.historyId) 
            // to PascalCase properties used in the component's state (e.g., HistoryId)
            HistoryId: r.historyId,
            PatientId: r.patientId,
            Diagnosis: r.diagnosis,
            DateOfVisit: r.dateOfVisit,
            PatientName: r.patientName || `Patient ID ${r.patientId}`, 
            DoctorName: r.doctorName,
          }));
          
          normalized.sort((a, b) => new Date(b.DateOfVisit) - new Date(a.DateOfVisit));
          setHistoryRecords(normalized);
        }

      } catch (err) {
        if (alive) {
          setError(err.message || 'An unexpected error occurred while fetching medical history.');
          setHistoryRecords([]);
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => { alive = false; };
  }, [user, patientId, getDoctorPatientsHistoryByEmail, getPatientHistoryDetails]); 


  // Handler for the varbinary file download
  const handleDownload = async (id, name) => {
    try {
      await downloadTreatmentFile(id, name);
    } catch (err) {
      alert(`Download failed: ${err.message || 'Could not download the file.'}`);
    }
  };

  // Filter logic
  const filtered = useMemo(() => {
    if (!search.trim()) return historyRecords;
    const s = search.toLowerCase();
    return historyRecords.filter((r) => {
      const d = r.Diagnosis ? String(r.Diagnosis).toLowerCase() : '';
      const name = r.PatientName ? String(r.PatientName).toLowerCase() : '';
      const dateStr = formatDate(r.DateOfVisit);
      return d.includes(s) || dateStr.toLowerCase().includes(s) || name.includes(s) || String(r.PatientId).includes(s);
    });
  }, [historyRecords, search]);


  // --- Render Logic ---
  if (!user) return <div className="loading-state-message">Please log in to view this page.</div>;
  
  if (loading) return <div className="loading-state-message">Loading medical history for {contextName}...</div>;
  if (error) return <div className="error-message">{error}</div>;


  return (
    <div className="patient-history-page">
      <h1 className="page-title">Patient Medical History</h1>
      <p className="page-subtitle">
        Displaying records for <strong>{contextName}</strong>
      </p>
      
      <div className="search-bar-container">
        <FaSearch className="search-icon" />
        <input
          type="text"
          placeholder="Filter by diagnosis, patient name, date, or ID..."
          className="search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      
      <div className="card-panel selection-card">
        <h3 className="select-patient-title">
          <FaUser className="large-icon" /> 
          Medical Records ({filtered.length} found)
        </h3>

        <div className="history-list">
          {filtered.length > 0 ? (
            filtered.map((record) => (
              <HistoryItem
                key={record.HistoryId || `${record.PatientId}-${record.DateOfVisit}-${record.Diagnosis}`}
                diagnosis={record.Diagnosis || 'N/A'}
                date={formatDate(record.DateOfVisit)}
                patientId={record.PatientId} 
                patientName={record.PatientName} 
                onDownloadClick={handleDownload}
              />
            ))
          ) : (
            <p className="no-appointments">
              {patientId > 0 
                ? `No medical history records found for Patient ID ${patientId}.`
                : 'No medical history records found for any associated patients.'
              }
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientHistory;