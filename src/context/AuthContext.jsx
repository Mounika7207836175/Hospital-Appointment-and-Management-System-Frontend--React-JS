import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { fetchLoggedInPatientDetails } from '../api/AppointmentApi';
 
const API_BASE_URL = 'https://localhost:7243/api';
const AuthContext = createContext(null);
 
const API_ENDPOINTS = {
    Patient: `${API_BASE_URL}/Users/register-patient`,
    Doctor: `${API_BASE_URL}/Users/register-doctor`,
    Staff: `${API_BASE_URL}/Users/register-staff`,
};
 
export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem('token') || null);
    const [user, setUser] = useState(null);
    const [error, setError] = useState(null);
 
    useEffect(() => {
        const storedToken = localStorage.getItem('token');
        const storedRole = localStorage.getItem('role');
        const storedEmail = localStorage.getItem('email');
 
        if (storedToken && storedRole && storedEmail) {
            setToken(storedToken);
            setUser({
                email: storedEmail,
                role: storedRole
            });
        }
    }, []);
 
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
 
    const login = async (email, password) => {
        setError(null);
        try {
            // const claimedRole = 'Patient';
           
            const response = await axios.post(`${API_BASE_URL}/Users/login`, {
                email,
                password
            });
 
            const { token, role } = response.data;
            // console.log(response.data);
            // const finalRole = role || 'Patient';
            if (!role) {
                throw new Error("User role not returned from backend.");
            }
            const finalRole = role;
            if (finalRole !== 'Patient') {
                localStorage.removeItem('patientId');
            }
 
            localStorage.setItem('token', token);
            localStorage.setItem('role', finalRole);
            localStorage.setItem('email', email);
            setToken(token);
 
            let firstName = null;
            let lastName = null;
            let patientId = null;
 
            if (finalRole === 'Patient') {
                try {
                    const patientData = await fetchLoggedInPatientDetails({ email });
                    firstName = patientData.firstName;
                    lastName = patientData.lastName;
                    patientId = patientData.id;
                    // console.log(patientData);
                    if (patientId) {
                        localStorage.setItem('patientId', patientId);
                    }
                } catch (detailErr) {
                    console.error("Failed to fetch patient details after login:", detailErr);
                }
            }
           
 
            setUser({
                email,
                role: finalRole,
                firstName,
                lastName
            });
 
            const rolePathSegment = finalRole.toLowerCase().replace(/\s/g, '');
            let redirectPath = `/${rolePathSegment}`;
            if (rolePathSegment === 'patient') {
                redirectPath += '/dashboard';
            }
 
            return { success: true, role: finalRole, path: redirectPath };
           
        } catch (err) {
            console.error("Login failed:", err);
            const errorMessage = err.response?.data?.errorMessage || err.response?.data?.message || "Login failed. Please check your credentials.";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        }
    };
 
    //  Force login for Admin (not in DB)
    const forceLogin = (email, role) => {
        const dummyToken = 'admin-token-123';
        localStorage.setItem('token', dummyToken);
        localStorage.setItem('role', role);
        localStorage.setItem('email', email);
        setToken(dummyToken);
        setUser({ email, role });
 
        const rolePathSegment = role.toLowerCase().replace(/\s/g, '');
        let redirectPath = `/${rolePathSegment}`;
        if (rolePathSegment === 'admin') {
            redirectPath += '/dashboard';
        }
 
        return { success: true, role, path: redirectPath };
    };
 
    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('email');
        localStorage.removeItem('patientId');
    };
 
    const value = {
        token,
        user,
        error,
        login,
        logout,
        registerUser,
        forceLogin, //  Added to context
        isAuthenticated: !!token,
    };
 
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
 
export const useAuth = () => {
    return useContext(AuthContext);
};