import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaCheckCircle, FaChartLine, FaClock } from 'react-icons/fa';
import { useDoctorService } from '../../services/doctorService';
import { useAuth } from '../../context/AuthContext';
import './TodayAppointments.css';
import './DoctorDashboardLayout.css';

// ====================================================================
// ⭐ UTILITY: Helper to determine the dynamic status
// FIX: Corrected for UTC time zone offset by setting local hours from UTC components.
// ====================================================================
const calculateAppointmentStatus = (appointment) => {
    try {
        const now = new Date();
        
        // 1. Parse the UTC time string from the API (e.g., "2025-10-23T16:00:00.000Z")
        const apiStartUTC = new Date(appointment.startTime);
        const apiEndUTC = new Date(appointment.endTime);

        // Fallback for invalid dates
        if (isNaN(apiStartUTC.getTime()) || isNaN(apiEndUTC.getTime())) return 'Confirmed';
        
        // 2. Extract the Doctor's intended *Local Time* components (HH:MM) from the UTC object.
        // We use getUTCHours/Minutes assuming the time stored (e.g., 16:00Z) represents the 
        // doctor's intended local time (e.g., 16:00 IST).
        const startHour = apiStartUTC.getUTCHours();
        const startMinute = apiStartUTC.getUTCMinutes();
        const endHour = apiEndUTC.getUTCHours();
        const endMinute = apiEndUTC.getUTCMinutes();

        // 3. Create the *Local* start and end time objects for today's date
        // setHours() will apply the local time zone offset correctly based on the hours/minutes.
        const start = new Date();
        start.setHours(startHour, startMinute, 0, 0); 
        
        const end = new Date();
        end.setHours(endHour, endMinute, 0, 0); 

        const nowTime = now.getTime();
        const startTime = start.getTime();
        const endTime = end.getTime();
        
        // Correct comparison logic
        if (nowTime > endTime) return 'Completed';
        if (nowTime >= startTime && nowTime <= endTime) return 'In Progress';
        return 'Confirmed'; // Treat 'Upcoming' appointments as 'Confirmed'
        
    } catch (e) {
        console.warn("Error calculating status:", e);
        return 'Confirmed';
    }
};

// ====================================================================
// ⭐ PRESENTATIONAL COMPONENTS
// ====================================================================

const AppointmentStats = ({ Icon, count, label, statusClass }) => (
     <div className={`stat-box ${statusClass}`}>
         <div className="stat-icon-wrapper">
             <Icon className="stat-icon" />
         </div>
         <div className="stat-content">
             <span className="stat-count">{count}</span>
             <span className="stat-label">{label}</span>
         </div>
    </div>
);

const AppointmentItem = ({ time, id, name, details, status, patientId }) => ( 
    <div className={`appointment-item ${status.toLowerCase().replace(/\s/g, '-')}`}>
        <div className="appointment-grid">
            <div className="time-info">
                <div className="time">{time}</div>
                <div className={`status-tag ${status.toLowerCase().replace(/\s/g, '-')}`}>{status}</div>
            </div>
            
            {/* Complaint column will hold the Appointment ID/Patient ID details */}
            <div className="complaint">
                 <div className="details">{details}</div> 
            </div> 
            
            {/* Patient Info is moved to the right (CSS handles grid-column 3) */}
            <div className="patient-info">
                <div className="name">{name}</div>
            </div>
            
            {/* Action buttons/text would go here if needed */}
        </div>
    </div>
);


// ====================================================================
// ⭐ MAIN COMPONENT LOGIC
// ====================================================================

const TodayAppointments = () => {
    const { user } = useAuth();
    const { getTodayAppointments, fetchPatientDetails } = useDoctorService(); 
    
    const doctorEmail = user?.email || user?.id || null; 

    const [appointments, setAppointments] = useState([]);
    const [patientDataMap, setPatientDataMap] = useState({}); 
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // State to trigger re-render for time-based status updates
    const [currentTimeTick, setCurrentTimeTick] = useState(Date.now());
    
    const todayDisplay = new Date().toLocaleDateString('en-GB'); 

    const todayDateString = useMemo(() => {
        const isoString = new Date().toISOString(); 
        return encodeURIComponent(isoString);
    }, []);
    
    const reCalculateStatuses = useCallback((currentAppointments) => {
        return currentAppointments.map(appt => {
            const calculatedStatus = calculateAppointmentStatus({ 
                status: appt.status || 'Scheduled', 
                startTime: appt.startTime, 
                endTime: appt.endTime 
            });
            return { ...appt, calculatedStatus };
        });
    }, []);
    
    const processAppointments = useCallback((fetchedAppointments) => {
        return fetchedAppointments.map(appt => {
            
            const appointmentId = appt.appointment_Id;
            const patientId = appt.patient_Id;
            const startTimeStr = appt.start_Time; 
            const endTimeStr = appt.end_Time;
            
            const startTime = startTimeStr; 
            const endTime = endTimeStr; 
            
            // This relies on the fixed calculateAppointmentStatus
            const calculatedStatus = calculateAppointmentStatus({ status: appt.status || 'Scheduled', startTime, endTime });
            
            let displayTime;
            if (startTime && endTime) {
                const extractTime = (dateTimeStr) => {
                    if (!dateTimeStr || typeof dateTimeStr !== 'string') return 'N/A';
                    // Extract time using UTC hours to show the local scheduled time (e.g., 09:30)
                    const date = new Date(dateTimeStr);
                    if (isNaN(date.getTime())) return 'N/A';

                    // Use UTC components to show the time as intended by the doctor
                    const hours = String(date.getUTCHours()).padStart(2, '0');
                    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
                    return `${hours}:${minutes}`;
                };

                const startStr = extractTime(startTimeStr);
                const endStr = extractTime(endTimeStr);
                displayTime = `${startStr} - ${endStr}`;
            } else {
                displayTime = `Time Missing`;
            }

            return {
                ...appt,
                appointmentId, 
                patientId, 
                calculatedStatus,
                displayTime,
                startTime,
                endTime,
            };
        }).sort((a, b) => {
            // Sorting based on the UTC time from the API is correct
            const timeA = new Date(a.startTime).getTime();
            const timeB = new Date(b.endTime).getTime(); 
            return timeA - timeB;
        });
    }, []);

    // ⭐ STEP 1: Fetch Appointments
    const fetchAppointments = useCallback(async () => {
        if (!doctorEmail) {
            setLoading(false);
            return;
        }
        
        setLoading(true);
        setError(null);
        try {
            const rawAppointments = await getTodayAppointments(doctorEmail, todayDateString); 
            const enrichedAppointments = processAppointments(rawAppointments);
            setAppointments(enrichedAppointments);
        } catch (err) {
            console.error("Fetch Appointments Error:", err); 
            setError(`Failed to load schedule. ${err.message}`);
            setAppointments([]); 
        } finally {
            setLoading(false);
        }
    }, [doctorEmail, getTodayAppointments, todayDateString, processAppointments]); 

    // ⭐ STEP 2: Timer for Status Recalculation (THE STATS FIX)
    useEffect(() => {
        // Recalculate every 10 seconds to ensure smooth transitions
        const intervalId = setInterval(() => {
            setAppointments(prevAppointments => reCalculateStatuses(prevAppointments));
            setCurrentTimeTick(Date.now()); 
        }, 10000); 

        return () => clearInterval(intervalId);
    }, [reCalculateStatuses]); 


    // STEP 3: Initial Load Trigger 
    useEffect(() => {
        if(doctorEmail) {
            fetchAppointments(); 
        } else {
            setLoading(false);
        }
    }, [fetchAppointments, doctorEmail]);

    // STEP 4: Fetch Patient Names
    useEffect(() => {
        if (appointments.length === 0) return;

        const patientIdsToFetch = Array.from(new Set(appointments.map(a => a.patientId).filter(id => id)));
        
        const fetchAllPatientData = async () => {
            const results = await Promise.all(
                patientIdsToFetch.map(id => 
                    fetchPatientDetails(id)
                        .then(details => ({ id, details }))
                        .catch(e => {
                            console.warn(`Failed to fetch details for Patient ID ${id}`, e);
                            return { id, details: null };
                        })
                )
            );
            
            const newMap = results.reduce((acc, { id, details }) => {
                if (details) {
                    acc[id] = details;
                }
                return acc;
            }, {});
            
            setPatientDataMap(prevMap => ({ ...prevMap, ...newMap }));
        };

        fetchAllPatientData();
    }, [appointments, fetchPatientDetails]);


    // ====================================================================
    // RENDER LOGIC 
    // ====================================================================
    
    // Stats calculation based on the dynamic 'calculatedStatus'
    const appointmentsForStats = appointments.filter(a => a.patientId); 
    const totalAppointments = appointmentsForStats.length;
    const completedCount = appointmentsForStats.filter(a => a.calculatedStatus === 'Completed').length;
    const inProgressCount = appointmentsForStats.filter(a => a.calculatedStatus === 'In Progress').length;
    
    // ✅ FIX: Correct logic for Remaining count (explicitly filtered)
    const remainingCount = appointmentsForStats.filter(a => a.calculatedStatus === 'Confirmed').length;


    if (!doctorEmail) {
        return <div className="loading-state-message">Waiting for user authentication...</div>;
    }

    if (loading) {
        return <div className="loading-state-message">Loading today's schedule...</div>;
    }
    
    if (error) {
        return <div className="error-state-message">Error: {error}</div>;
    }


    return (
        <div className="today-appointments-page">
            <h1 className="page-title">Today's Appointments</h1>
            <p className="page-subtitle">Your schedule for {todayDisplay}</p>

            <div className="stats-grid">
                <AppointmentStats Icon={FaChartLine} count={totalAppointments} label="Total Appointments" statusClass="total" />
                <AppointmentStats Icon={FaCheckCircle} count={completedCount} label="Completed" statusClass="completed" />
                <AppointmentStats Icon={FaClock} count={inProgressCount} label="In Progress" statusClass="in-progress" />
                <AppointmentStats Icon={FaCalendarAlt} count={remainingCount} label="Remaining" statusClass="scheduled" /> 
            </div>

            <div className="card-panel schedule-panel">
                <h2 className="schedule-header">Today's Schedule - {todayDisplay}</h2>
                <div className="appointment-list">
                    {appointments.length > 0 ? (
                        appointments.map((appt) => {
                            const patientData = patientDataMap[appt.patientId] || {};
                            
                            const patientName = patientData.name || 
                                                     (patientData.firstName && patientData.lastName ? 
                                                     `${patientData.firstName} ${patientData.lastName}` : 
                                                     `Patient ID ${appt.patientId}`);
                                                     
                            // Combine Name and Patient ID to match the image structure but maintain data integrity
                            const nameDisplay = patientName;
                            const detailsText = `Appointment ID: ${appt.appointmentId} • Patient ID: ${appt.patientId}`;
                            
                            return (
                                   <AppointmentItem 
                                        key={appt.appointmentId} 
                                        time={appt.displayTime} 
                                        id={appt.appointmentId} 
                                        name={nameDisplay} // Name in the dedicated patient-info column
                                        details={detailsText} // Details in the complaint column
                                        status={appt.calculatedStatus} 
                                        patientId={appt.patientId}
                                    />
                            );
                        })
                    ) : (
                        <p className="no-appointments">No appointments scheduled for today.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TodayAppointments;