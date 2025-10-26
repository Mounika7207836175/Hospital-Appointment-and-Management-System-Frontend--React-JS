import axios from 'axios';
import { useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext'; 

const API_BASE_URL = 'https://localhost:7243/api'; 

export const useRoleService = () => {
    const { token, logout } = useAuth(); 

    const protectedAxios = useMemo(() => {
        return axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : null 
            }
        });
    }, [token]);

    const getProfileDetails = useCallback(async (userIdentifier, role) => {
        if (!token || !userIdentifier || !role) {
             throw new Error("Authentication or User details missing.");
        }

        const url = `/Users/email/${userIdentifier}`; 
        
        try {
            const response = await protectedAxios.get(url);
            const apiData = response.data; 

            if (!apiData) {
                throw new Error("Received empty data from profile API.");
            }

            let roleDetails = {};
            const lowerRole = role.toLowerCase();
            
            const getRoleKey = (r) => {
                if (r === 'doctor') return 'doctorDetails';
                if (r === 'patient') return 'patientDetails';
                if (r === 'staff') return 'staffDetails';
                return null;
            };

            const roleKey = getRoleKey(lowerRole);
            roleDetails = (roleKey && apiData[roleKey]) ? apiData[roleKey] : {};
            
            const firstName = roleDetails.firstName || apiData.firstName || '';
            const lastName = roleDetails.lastName || apiData.lastName || '';
            
            const phone = roleDetails.phone || 'N/A';
            const qualification = roleDetails.qualification || 'N/A'; 
            const experience = roleDetails.experience || 'N/A'; 
            
            return {
                id: userIdentifier, 
                role: role,
                fullName: `${firstName} ${lastName}`.trim() || 'No Name', 
                email: userIdentifier,
                phone: phone, 
                specialization: roleDetails.specialization || 'N/A', 
                qualification: qualification,
                experience: experience,
                stats: apiData.stats || { totalPatients: '0', todayAppointments: '0' } 
            };

        } catch (error) {
            if (error.response && error.response.status === 401) {
                logout(); 
            }
            throw error;
        }
    }, [token, protectedAxios, logout]);

    return { getProfileDetails };
};