import { useAuth } from '../context/AuthContext';
import { useCallback } from 'react'; // <-- Import useCallback

const API_BASE = 'https://localhost:7243/api/MedicalHistory';

export const useMedicalHistoryService = () => {
  const { token } = useAuth();

  const baseHeaders = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    Accept: '*/*',
  };

  // 🔥 Wrap with useCallback to prevent re-creation on every render
  const getPatientHistoryDetails = useCallback(async (patientId) => {
    if (!patientId || isNaN(patientId)) {
      throw new Error('Invalid Patient ID provided for history lookup.');
    }
    const res = await fetch(`${API_BASE}/patient/${patientId}`, {
      method: 'GET',
      headers: baseHeaders,
    });
    if (!res.ok) throw new Error((await res.text()) || `Failed to fetch history for patient ID ${patientId}`);
    return res.json();
  }, [token]); // Dependency is token (via baseHeaders)

  // 🔥 Wrap with useCallback to prevent re-creation on every render
  const getDoctorPatientsHistoryByEmail = useCallback(async (doctorEmail) => {
    const res = await fetch(
      `${API_BASE}/doctor/email/${encodeURIComponent(doctorEmail)}/patients-history`,
      { method: 'GET', headers: baseHeaders }
    );
    if (!res.ok) throw new Error((await res.text()) || 'Failed to fetch doctor patients history list');
    return res.json();
  }, [token]); // Dependency is token (via baseHeaders)


  // 🔥 Wrap with useCallback to prevent re-creation on every render
  const downloadTreatmentFile = useCallback(async (patientId, patientName) => {
    // ... (download logic - same as before) ...
    const res = await fetch(`${API_BASE}/patient/${patientId}/treatment-file`, {
      method: 'GET',
      headers: baseHeaders,
    });
    if (!res.ok) throw new Error((await res.text()) || 'Failed to download treatment file (Check if file exists)');

    const blob = await res.blob();
    const cd = res.headers.get('Content-Disposition') || '';
    const match = /filename="?([^"]+)"?/i.exec(cd);
    const serverFileName = match?.[1];
    const fileName = serverFileName || `${patientName}_Treatment.pdf`;

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }, [token]); // Dependency is token (via baseHeaders)


  return { getPatientHistoryDetails, getDoctorPatientsHistoryByEmail, downloadTreatmentFile };
};