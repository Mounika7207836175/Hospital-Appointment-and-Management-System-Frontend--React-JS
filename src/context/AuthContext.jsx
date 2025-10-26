import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { fetchLoggedInPatientDetails } from '../api/AppointmentApi';

// UPDATE THIS: Ensure this matches the port your C# backend is running on (e.g., 7243)
const API_BASE_URL = 'https://localhost:7243/api'; 
const AuthContext = createContext(null);

// --- Define the specific registration endpoints ---
const API_ENDPOINTS = {
    Patient: `${API_BASE_URL}/Users/register-patient`,
    Doctor: `${API_BASE_URL}/Users/register-doctor`,
    Staff: `${API_BASE_URL}/Users/register-staff`,
};

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [user, setUser] = useState(null); 
    const [error, setError] = useState(null);

    // Placeholder for forceLogin if needed (e.g., for Admin login bypass)
    // const forceLogin = (email, role) => { /* ... implementation ... */ };

    // --- NEW FUNCTION: registerUser ---
    const registerUser = async (apiPayload, role) => {
        setError(null);
        const apiUrl = API_ENDPOINTS[role];

        if (!apiUrl) {
            return { success: false, message: 'Invalid registration role provided.' };
        }

        try {
            await axios.post(apiUrl, apiPayload);
            return { 
                success: true, 
                message: `Registration successful! Please sign in with your new account.`
            };
        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Registration failed. The email may already be in use.';
            setError(errorMessage);
            return { 
                success: false, 
                message: errorMessage 
            };
        }
    };

    // --- MODIFIED LOGIN FUNCTION ---
    const login = async (email, password) => { 
        setError(null);
        try {
            // CRITICAL FIX: Hardcode 'Patient' as the claimedRole for the API payload.
            const claimedRole = 'Patient';
            
            const response = await axios.post(`${API_BASE_URL}/Users/login`, {
                email,
                password,
                claimedRole // Sent to the backend
            });

            // The backend must return 'token' and 'role' (the user's actual role)
            const { token, role } = response.data;
            localStorage.setItem('token', token);
            setToken(token);

            let firstName = null;
            let lastName = null;
            let patientId = null;
            const finalRole = role || 'Patient'; // Use the role returned by the backend

            // 1. Fetch Patient Details and Store ID
            if (finalRole === 'Patient') {
                try {
                    const patientData = await fetchLoggedInPatientDetails({ email });
                    
                    firstName = patientData.firstName;
                    lastName = patientData.lastName;
                    patientId = patientData.id;

                    // CRITICAL: Ensure patientId is stored in local storage
                    if (patientId) {
                        localStorage.setItem('patientId', patientId); 
                    }
                } catch (detailErr) {
                    console.error("Failed to fetch patient details after login:", detailErr);
                }
            }

            // 2. Set User State
            setUser({
                email,
                role: finalRole,
                firstName,
                lastName
            });

            // 3. Calculate Redirect Path (The new logic for specific dashboard path)
            const rolePathSegment = finalRole.toLowerCase().replace(/\s/g, '');
            let redirectPath = `/${rolePathSegment}`;

            // Check if the role is 'Patient' and append '/dashboard'
            if (rolePathSegment === 'patient') {
                redirectPath += '/dashboard'; 
            }

            // Return success status and the calculated path
            return { success: true, role: finalRole, path: redirectPath }; 
            
        } catch (err) {
            console.error("Login failed:", err);
            const errorMessage = err.response?.data?.errorMessage || err.response?.data?.message || "Login failed. Please check your credentials.";
            setError(errorMessage); 
            
            return { success: false, message: errorMessage };
        }
    };


    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('patientId'); 
    };

    const value = {
        token,
        user,
        error,
        login,
        logout,
        registerUser,
        isAuthenticated: !!token, 
    };
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    return useContext(AuthContext);
};