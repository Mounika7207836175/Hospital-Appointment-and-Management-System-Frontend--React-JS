import axios from 'axios';

export const fetchMedicalRecords = () => {
  const token = localStorage.getItem('token');
  if (!token) return Promise.reject(new Error("No token found"));

  return axios.get('https://localhost:7243/api/MedicalHistory', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
};

export const uploadMedicalHistory = (formData) => {
  const token = localStorage.getItem('token');
  if (!token) return Promise.reject(new Error("No token found"));

  return axios.post('https://localhost:7243/api/MedicalHistory/upload', formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data'
    }
  });
};