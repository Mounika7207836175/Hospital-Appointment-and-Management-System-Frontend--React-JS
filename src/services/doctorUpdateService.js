import axios from 'axios';
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = 'https://localhost:7243/api';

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

    const parts = data.fullName.split(' ');
    const userUpdateDTO = {
      firstName: parts[0],
      lastName: parts.slice(1).join(' ') || '',
      phone: data.phone || '',
      gender: data.gender || ''
    };

    const doctorUpdateDTO = {
      specialization: data.specialization || '',
      experience: data.experience || ''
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
