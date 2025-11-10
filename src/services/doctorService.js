// ../../services/doctorService.js (MODIFIED)

import axios from 'axios';
import { useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext'; 

const API_BASE_URL = 'https://localhost:7243/api'; 

export const useDoctorService = () => { // Renamed from useDoctorUpdateService for consolidation
    const { token } = useAuth(); 

    const protectedAxios = useMemo(() => {
        return axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : null 
            }
        });
    }, [token]);

    // ... (Existing getTodayAppointments and fetchPatientDetails functions) ...

    const getTodayAppointments = useCallback(async (doctorEmail, dateString) => { 
        if (!token) throw new Error("Authentication required.");
        if (!doctorEmail) throw new Error("Doctor email missing.");

        const encodedEmail = encodeURIComponent(doctorEmail);
        const url = `/Appointment/doctor/email/${encodedEmail}/${dateString}`; 
        
        try {
            const response = await protectedAxios.get(url); 
            return response.data; 
        } catch (error) {
            const status = error.response?.status;
            if (status === 404) {
                console.log("Received 404, treating as no appointments.");
                return []; 
            }
            throw new Error(`Appointment fetch failed. Status: ${status}.`);
        }
    }, [token, protectedAxios]);
    
    const fetchPatientDetails = useCallback(async (patientId) => {
        if (!token || !patientId) return null;
        
        const url = `/Patients/getById/${patientId}`; 
        
        try {
            const response = await protectedAxios.get(url);
            return {
                name: `${response.data.firstName} ${response.data.lastName}`, 
                complaint: "Not applicable for this API." 
            };
        } catch (error) {
            console.warn(`Could not fetch details for Patient ID: ${patientId}`, error);
            return {
                name: `Patient ID ${patientId} (Name Load Error)`,
                complaint: "Failed to load name details." 
            };
        }
    }, [token, protectedAxios]);

    // ⭐ NEW: Leave Request Function
    const requestDoctorLeave = useCallback(async (leaveData) => {
        if (!token) throw new Error("Authentication required.");
        
        try {
            // Send the leave request to the new backend endpoint
            const response = await protectedAxios.post('/Doctors/leave', leaveData);
            return response.data.message; // Return the success message from the backend
        } catch (error) {
            // Extract the specific error message from the backend (e.g., "Doctor is already on leave")
            const errorMessage = error.response?.data?.error || 'An unexpected error occurred during leave submission.';
            throw new Error(errorMessage);
        }
    }, [token, protectedAxios]);


    return { 
        getTodayAppointments, 
        fetchPatientDetails,
        requestDoctorLeave, // ⭐ EXPOSE THE NEW FUNCTION
    };
};

// --- doctorUpdateService hook is no longer needed if combined, but keeping it separate for safety ---
// You MUST ensure only ONE of these hooks is used to call requestDoctorLeave.
// Since the original code had doctorService.js, I will assume you use useDoctorService for the leave function.

export const useDoctorUpdateService = () => {
    // ... (UNCHANGED UPDATE LOGIC) ...
    // ... (kept separate for clarity, but you may want to move updateProfile to useDoctorService)
    const { token } = useAuth(); 

    const protectedAxios = useMemo(() => {
        return axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : null 
            }
        });
    }, [token]);

    const updateProfile = async (email, data) => {
        if (!token) {
            throw new Error("Authentication token missing.");
        }

        const parts = (data.fullName || '').split(' ');
        const userUpdateDTO = {
            firstName: parts[0] || '',
            lastName: parts.slice(1).join(' ') || '', 
            phone: data.phone || '' 
        };

        const doctorUpdateDTO = {
            specialization: data.specialization || '',
            qualification: data.qualification || '',
            experience: data.experience || '',
        };
        
        try {
            await protectedAxios.put(`/Users/${email}`, userUpdateDTO); 
            await protectedAxios.put(`/Doctors/update/${email}`, doctorUpdateDTO); 
            
            return true;
        } catch (error) {
            throw new Error(`Profile update failed: ${error.response?.data?.message || error.message}`);
        }
    };

    return { updateProfile };
};