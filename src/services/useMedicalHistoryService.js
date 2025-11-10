import { useAuth } from '../context/AuthContext';
import { useCallback } from 'react';

// NOTE: Assuming this is the base URL for your MedicalHistoryController
const API_BASE = 'https://localhost:7243/api/MedicalHistory'; 

export const useMedicalHistoryService = () => {
    const { token } = useAuth();

    const baseHeaders = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        Accept: '*/*',
    };

    const getPatientHistoryDetails = useCallback(async (patientId) => {
        if (!patientId || isNaN(patientId)) {
            throw new new Error('Invalid Patient ID provided for history lookup.');
        }
        const res = await fetch(`${API_BASE}/patient/${patientId}`, {
            method: 'GET',
            headers: baseHeaders,
        });
        if (!res.ok) throw new Error((await res.text()) || `Failed to fetch history for patient ID ${patientId}`);
        return res.json();
    }, [token]);

    // This function is no longer used for the 'today's patients' logic but is kept for completeness.
    const getDoctorPatientsHistoryByEmail = useCallback(async (doctorEmail) => {
        const res = await fetch(
            `${API_BASE}/doctor/email/${encodeURIComponent(doctorEmail)}/patients-history`,
            { method: 'GET', headers: baseHeaders }
        );
        if (!res.ok) throw new Error((await res.text()) || 'Failed to fetch doctor patients history list');
        return res.json();
    }, [token]);

    // 🔥 NEW FUNCTION: Fetches Patient IDs with appointments today
    const getTodaysAppointmentPatientIds = useCallback(async (doctorEmail) => {
        const res = await fetch(
            // Calls the new backend endpoint
            `${API_BASE}/doctor/email/${encodeURIComponent(doctorEmail)}/today-patients`,
            { method: 'GET', headers: baseHeaders }
        );
        // Handle 404/no content gracefully by returning an empty array
        if (res.status === 404) return [];
        if (!res.ok) throw new Error((await res.text()) || 'Failed to fetch today\'s patient list');
        
        // Returns an array of numbers (Patient IDs)
        return res.json(); 
    }, [token]);

    const downloadTreatmentFile = useCallback(async (patientId, patientName) => {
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
    }, [token]);

    return { 
        getPatientHistoryDetails, 
        getDoctorPatientsHistoryByEmail, 
        downloadTreatmentFile,
        getTodaysAppointmentPatientIds // <= New export
    };
};