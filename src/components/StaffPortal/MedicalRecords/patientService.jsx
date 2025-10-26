import axios from 'axios';

const API_BASE = 'https://localhost:7243/api/Patients'; // ✅ Use HTTPS

export const fetchPatients = async () => {
  const token = localStorage.getItem('token'); // ✅ Use correct key if stored as 'token'

  if (!token) {
    return Promise.reject(new Error("No token found"));
  }

  return axios.get(API_BASE, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};