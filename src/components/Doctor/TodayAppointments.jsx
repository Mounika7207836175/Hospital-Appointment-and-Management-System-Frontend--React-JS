import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
// ⭐ IMPORT ALL REQUIRED ICONS including FaListAlt for Total view
import { FaCalendarAlt, FaCheckCircle, FaChartLine, FaClock, FaTimesCircle, FaHourglassHalf, FaListAlt } from 'react-icons/fa'; 
import { useDoctorService } from '../../services/doctorService';
import { useAuth } from '../../context/AuthContext';
import { calculateAppointmentStatus } from '../../utils/appointmentHelpers';
import './TodayAppointments.css';
import './DoctorDashboardLayout.css';

// ====================================================================
// ⭐ PRESENTATIONAL COMPONENTS
// ====================================================================

const AppointmentItem = ({ time, id, name, details, status, patientId }) => ( 
    <div className={`appointment-item ${status.toLowerCase().replace(/\s/g, '-')}`}>
        <div className="appointment-grid">
            <div className="time-info">
                <div className="time">{time}</div>
                <div className={`status-tag ${status.toLowerCase().replace(/\s/g, '-')}`}>{status}</div>
            </div>
            
            <div className="complaint">
                <div className="details">{details}</div> 
            </div> 
            
            <div className="patient-info">
                <div className="name">{name}</div>
            </div>
            
        </div>
    </div>
);

const AppointmentListBox = ({ title, appointments, patientDataMap, statusClass }) => {
    return (
        <div className={`appointment-list-box ${statusClass}`}>
            <div className="appointment-list">
                {appointments.length > 0 ? (
                    appointments.map((appt) => {
                        const patientData = patientDataMap[appt.patientId] || {};
                        const patientName = patientData.name || 
                                                     (patientData.firstName && patientData.lastName ? 
                                                     `${patientData.firstName} ${patientData.lastName}` : 
                                                     `Patient ID ${appt.patientId}`);
                        
                        const detailsText = `Appointment ID: ${appt.appointmentId} • Patient ID: ${appt.patientId}`;
                        
                        return (
                            <AppointmentItem 
                                key={appt.appointmentId} 
                                time={appt.displayTime} 
                                id={appt.appointmentId} 
                                name={patientName} 
                                details={detailsText}
                                status={appt.calculatedStatus} 
                                patientId={appt.patientId}
                            />
                        );
                    })
                ) : (
                    <p className="no-appointments">No {title.toLowerCase()} appointments.</p>
                )}
            </div>
        </div>
    );
};


// ====================================================================
// ⭐ MAIN COMPONENT LOGIC (UPDATED RENDER)
// ====================================================================

const TodayAppointments = () => {
    const { user } = useAuth();
    const { getTodayAppointments, fetchPatientDetails } = useDoctorService(); 
    
    const doctorEmail = user?.email || user?.id || null; 

    const [appointments, setAppointments] = useState([]);
    const [patientDataMap, setPatientDataMap] = useState({}); 
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // ⭐ State to track the currently selected view. Default is 'Total'.
    const [selectedView, setSelectedView] = useState('Total'); 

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
            
            const calculatedStatus = calculateAppointmentStatus({ status: appt.status || 'Scheduled', startTime, endTime });
            
            let displayTime;
            if (startTime && endTime) {
                const extractTime = (dateTimeStr) => {
                    if (!dateTimeStr || typeof dateTimeStr !== 'string') return 'N/A';
                    const date = new Date(dateTimeStr);
                    if (isNaN(date.getTime())) return 'N/A';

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
            const timeA = new Date(a.startTime).getTime();
            const timeB = new Date(b.endTime).getTime(); 
            return timeA - timeB;
        });
    }, []);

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

    
    useEffect(() => {
        const intervalId = setInterval(() => {
            setAppointments(prevAppointments => reCalculateStatuses(prevAppointments));
            setCurrentTimeTick(Date.now()); 
        }, 10000); 

        return () => clearInterval(intervalId);
    }, [reCalculateStatuses]); 


    useEffect(() => {
        if(doctorEmail) {
            fetchAppointments(); 
        } else {
            setLoading(false);
        }
    }, [fetchAppointments, doctorEmail]);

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
    // ⭐ CATEGORIZATION AND VIEW LOGIC
    // ====================================================================
    
    const appointmentsForStats = appointments.filter(a => a.patientId);
    
    // Categorize based on the calculatedStatus
    const completedAppts = appointmentsForStats.filter(a => a.calculatedStatus === 'Completed');
    const inProgressAppts = appointmentsForStats.filter(a => a.calculatedStatus === 'In Progress');
    // Using 'Remaining' label for 'Confirmed' appointments
    const remainingAppts = appointmentsForStats.filter(a => a.calculatedStatus === 'Confirmed'); 
    // Assuming backend passes 'Cancelled' status for explicit cancellations
    const cancelledAppts = appointmentsForStats.filter(a => a.status === 'Cancelled'); 
    
    // Recalculate stats based on new filtered arrays
    const totalAppointments = appointmentsForStats.length;
    const completedCount = completedAppts.length;
    const inProgressCount = inProgressAppts.length;
    const remainingCount = remainingAppts.length; // Remaining = Confirmed/Scheduled

    // Define all filter categories and their corresponding data
    const filterCategories = useMemo(() => [
        { key: 'Total', label: 'Total Appointments', icon: FaListAlt, data: appointmentsForStats, count: totalAppointments, statusClass: 'total' },
        { key: 'Completed', label: 'Completed', icon: FaCheckCircle, data: completedAppts, count: completedCount, statusClass: 'completed' },
        { key: 'InProgress', label: 'In Progress', icon: FaClock, data: inProgressAppts, count: inProgressCount, statusClass: 'in-progress' },
        { key: 'Remaining', label: 'Remaining', icon: FaCalendarAlt, data: remainingAppts, count: remainingCount, statusClass: 'scheduled' },
        { key: 'Cancelled', label: 'Cancelled', icon: FaTimesCircle, data: cancelledAppts, count: cancelledAppts.length, statusClass: 'cancelled' },
    ], [appointmentsForStats, totalAppointments, completedAppts, completedCount, inProgressAppts, inProgressCount, remainingAppts, remainingCount, cancelledAppts]);
    
    // Determine which list to display
    const currentViewData = filterCategories.find(c => c.key === selectedView) || filterCategories[0];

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

            {/* ⭐ Filter Button Group (Horizontal Bar) ⭐ */}
            <div className="appointment-filter-tabs-container">
                {filterCategories.map((category) => (
                    <button
                        key={category.key}
                        className={`filter-btn ${selectedView === category.key ? 'filter-active' : 'filter-inactive'} ${category.statusClass}`}
                        onClick={() => setSelectedView(category.key)}
                    >
                        <category.icon size={16} style={{ marginRight: '8px' }} />
                        {category.label} ({category.count})
                    </button>
                ))}
            </div>
            
            {/* ⭐ Single Appointments View Container ⭐ */}
            <div className="single-appointment-view">
                <h2 className={`view-title view-title-${currentViewData.statusClass}`}>
                    <currentViewData.icon size={22} style={{ marginRight: '10px' }} />
                    {currentViewData.label} ({currentViewData.count})
                </h2>
                
                <AppointmentListBox
                    title={currentViewData.label}
                    appointments={currentViewData.data}
                    patientDataMap={patientDataMap}
                    statusClass={currentViewData.statusClass}
                />
            </div>
        </div>
    );
};

export default TodayAppointments;