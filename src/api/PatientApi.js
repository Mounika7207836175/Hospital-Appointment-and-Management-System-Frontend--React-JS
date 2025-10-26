const API_BASE_URL = '/api'; 
export const fetchLoggedInPatient = async () => {
    const response = await fetch(`${API_BASE_URL}/Patients`); 
    
    if (!response.ok) {
        throw new Error('Failed to fetch logged-in patient details.');
    }
    
    // Assuming the response body is JSON like: { id: 5, name: "Jane Doe", ... }
    const patientData = await response.json(); 
    return patientData;
};
