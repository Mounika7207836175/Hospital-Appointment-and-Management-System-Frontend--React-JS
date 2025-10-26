// ../../services/doctorService.js (REWRITTEN & CORRECTED)

import axios from 'axios';
import { useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext'; 

const API_BASE_URL = 'https://localhost:7243/api'; 

export const useDoctorService = () => {
    const { token } = useAuth(); 

    // Memoize the Axios instance. It only changes if the token changes.
    const protectedAxios = useMemo(() => {
        return axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : null 
            }
        });
    }, [token]);
    
    // Memoize the appointment fetch function.
    const getTodayAppointments = useCallback(async (doctorEmail, dateString) => { 
        if (!token) throw new Error("Authentication required.");
        if (!doctorEmail) throw new Error("Doctor email missing.");

        const encodedEmail = encodeURIComponent(doctorEmail);
        const url = `/Appointment/doctor/email/${encodedEmail}/${dateString}`; 
        
        try {
            const response = await protectedAxios.get(url); 
            return response.data; 
        } catch (error) {
            // ⭐ FIX: Check if the error is a 404
            const status = error.response?.status;
            if (status === 404) {
                // If the API returns 404 when no appointments are found,
                // treat it as a success with an empty list.
                console.log("Received 404, treating as no appointments.");
                return []; 
            }
            // Re-throw any other error (e.g., 500, 401, 403)
            throw new Error(`Appointment fetch failed. Status: ${status}.`);
        }
    }, [token, protectedAxios]);
    
    // 🌟 ADDED: Patient detail fetch function using the provided API structure
    const fetchPatientDetails = useCallback(async (patientId) => {
        if (!token || !patientId) return null;
        
        const url = `/Patients/getById/${patientId}`; 
        
        try {
            const response = await protectedAxios.get(url);
            
            // Assuming firstName and lastName are available in the response
            return {
                name: `${response.data.firstName} ${response.data.lastName}`, 
                // We do not have the complaint here, so we return a placeholder.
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


    // 🔥 CORRECTED RETURN: Now includes fetchPatientDetails
    return { 
        getTodayAppointments, 
        fetchPatientDetails, // <--- This fixes the "is not a function" error
    };
};

// --- Update Service remains unchanged ---

export const useDoctorUpdateService = () => {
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

        // 🐞 FIX: Add safety check for data.fullName to prevent .split() error
        const parts = (data.fullName || '').split(' ');
        const userUpdateDTO = {
            firstName: parts[0] || '', // Ensure firstName is at least an empty string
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