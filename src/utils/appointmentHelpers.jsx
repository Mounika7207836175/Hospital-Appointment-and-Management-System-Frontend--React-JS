// src/utils/appointmentHelpers.js

export const calculateAppointmentStatus = (appointment) => {
    try {
        const now = new Date();
        const apiStartUTC = new Date(appointment.startTime);
        const apiEndUTC = new Date(appointment.endTime);

        if (isNaN(apiStartUTC.getTime()) || isNaN(apiEndUTC.getTime())) return 'Confirmed';

        const startHour = apiStartUTC.getUTCHours();
        const startMinute = apiStartUTC.getUTCMinutes();
        const endHour = apiEndUTC.getUTCHours();
        const endMinute = apiEndUTC.getUTCMinutes();

        const start = new Date();
        start.setHours(startHour, startMinute, 0, 0); 
        
        const end = new Date();
        end.setHours(endHour, endMinute, 0, 0); 

        const nowTime = now.getTime();
        const startTime = start.getTime();
        const endTime = end.getTime();
        
        if (nowTime > endTime) return 'Completed';
        if (nowTime >= startTime && nowTime <= endTime) return 'In Progress';
        return 'Confirmed'; // Treat 'Upcoming' appointments as 'Confirmed'
        
    } catch (e) {
        console.warn("Error calculating status:", e);
        return 'Confirmed';
    }
};