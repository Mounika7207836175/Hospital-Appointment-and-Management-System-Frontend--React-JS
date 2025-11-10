import React, { useState, useEffect, useCallback } from 'react';
import './Profile.css';
import './DoctorDashboardLayout.css';
import { FaPhone, FaEnvelope, FaCalendarAlt } from 'react-icons/fa'; // Added FaCalendarAlt
import { useAuth } from '../../context/AuthContext';
import { useRoleService } from '../../services/RoleService';
// Import the new/modified service hook
import { useDoctorService } from '../../services/doctorService'; 

// Simple Modal Component
const LeaveFormModal = ({ isOpen, onClose, onSubmit, doctorEmail, requestedByEmail }) => {
    const [leaveDate, setLeaveDate] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!isOpen) return null;

    const today = new Date().toISOString().split('T')[0];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        if (!leaveDate) {
            setError("Leave date is required.");
            return;
        }

        // ⭐ REQUIRED FIX: Client-side validation for Reason
        if (!reason.trim()) {
            setError("Please enter a reason for the leave.");
            return;
        }
        
        setIsSubmitting(true);
        
        try {
            await onSubmit({ 
                doctorEmail: doctorEmail,
                leaveDate: leaveDate,
                reason: reason.trim(), // Use trimmed reason
                requestedByEmail: requestedByEmail 
            });
            // Clear form and close on success (success handling moves to parent)
            setLeaveDate('');
            setReason('');
        } catch (err) {
            // Display error from the service
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <h2 className="modal-header">Apply for Leave</h2>
                {/* ⭐ NEW: Close Button */}
                <button className="modal-close-btn" onClick={onClose} disabled={isSubmitting}>
                    &times;
                </button>
                
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="leaveDate">Leave Date</label>
                        <input
                            id="leaveDate"
                            type="date"
                            value={leaveDate}
                            onChange={(e) => setLeaveDate(e.target.value)}
                            min={today}
                            required
                        />
                    </div>
                    <div className="form-group">
                        {/* ⭐ FIX: Removed "(Optional)" text */}
                        <label htmlFor="reason">Reason</label>
                        <textarea
                            id="reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows="3"
                            required // HTML required attribute for basic browser validation
                        />
                    </div>

                    {error && <p className="error-message">{error}</p>}
                    
                    <div className="modal-actions">
                        <button 
                            type="button" 
                            className="secondary-btn" 
                            onClick={onClose}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="primary-btn" 
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Submitting...' : 'Confirm Leave'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Profile Component (Main)
const Profile = () => {
    const { user } = useAuth();
    const { getProfileDetails } = useRoleService();
    // Use the service that now includes requestDoctorLeave
    const { requestDoctorLeave } = useDoctorService(); 

    const [isLoading, setIsLoading] = useState(true);
    // ⭐ NEW STATE FOR LEAVE
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [leaveStatusMessage, setLeaveStatusMessage] = useState({ type: null, text: '' }); // {type: 'success' | 'error', text: ''}

    const [profileData, setProfileData] = useState({
        fullName: 'Loading...',
        specialization: '...',
        doctorId: '...',
        qualification: '...',
        experience: '...',
        phone: 'N/A',
        email: '...',
    });

    // ... (fetchProfile useCallback and useEffect remains unchanged) ...

    const fetchProfile = useCallback(async (userIdentifier, role) => {
        setIsLoading(true);
        try {
            const data = await getProfileDetails(userIdentifier, role);
            setProfileData({
                fullName: data.fullName,
                specialization: data.specialization,
                doctorId: data.id,
                qualification: data.qualification || 'N/A',
                experience: data.experience || 'N/A',
                phone: data.phone || 'N/A',
                email: data.email || 'N/A',
            });
        } catch (error) {
            console.error("Failed to fetch profile:", error);
            setProfileData(prev => ({
                ...prev,
                fullName: 'Error Loading Profile',
                specialization: 'N/A',
                doctorId: 'N/A'
            }));
        } finally {
            setIsLoading(false);
        }
    }, [getProfileDetails]);

    useEffect(() => {
        const userIdentifier = user?.email;
        const userRole = user?.role;

        if (userIdentifier && userRole) {
            fetchProfile(userIdentifier, userRole);
        }
    }, [user, fetchProfile]);

    const getInitials = (name) => {
        if (!name || name === 'Loading...' || name === 'Error Loading Profile') return '??';
        const parts = name.split(' ');
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name[0].toUpperCase();
    };

    // ⭐ NEW LEAVE HANDLERS
    const handleLeaveSubmit = async (formData) => {
        try {
            const message = await requestDoctorLeave(formData);
            
            // Success: Display approval message and close modal
            setLeaveStatusMessage({ type: 'success', text: `Leave Approved: ${message}` });
            setIsLeaveModalOpen(false);
        } catch (error) {
            // Error: Display the specific error message (e.g., already on leave)
            setLeaveStatusMessage({ type: 'error', text: error.message });
            // Keep the modal open so the user can see the error
            throw error; // Re-throw so the modal component can catch it for the form
        }
    };
    
    // Clear status message after a few seconds
    useEffect(() => {
        if (leaveStatusMessage.text) {
            const timer = setTimeout(() => {
                setLeaveStatusMessage({ type: null, text: '' });
            }, 5000); // Hide after 5 seconds
            return () => clearTimeout(timer);
        }
    }, [leaveStatusMessage]);
    // ----------------------

    const { fullName, specialization, doctorId, experience, phone, email } = profileData; 
    
    // Determine if the user is a Doctor before rendering the leave button
    const isDoctor = user?.role?.toLowerCase() === 'doctor';

   return (
        <div className="profile-page">
            <h1 className="page-title">Doctor Profile</h1>
            <p className="page-subtitle">Manage your professional information</p>

            {/* LEAVE STATUS POPUP */}
            {leaveStatusMessage.text && (
                <div className={`status-popup ${leaveStatusMessage.type}`}>
                    {leaveStatusMessage.text}
                </div>
            )}

            <div className="profile-content-grid">
                {/* *** LEFT CARD: PROFESSIONAL INFO (UNCHANGED) ***
                */}
                <div className="card-panel professional-info">
                    <h2 className="panel-header">Professional Information</h2>
                    {/* ... (Doctor Header and Info Detail List) ... */}
                    <div className="doctor-header">
                        <div className="initials-circle">{isLoading ? '??' : getInitials(fullName)}</div>
                        <div className="name-id-block">
                            <div className="doctor-name">{fullName}</div>
                            <div className="doctor-id">Doctor ID: {doctorId}</div>
                        </div>
                    </div>

                    <div className="info-detail-list">
                        <div className="info-detail">
                            <div className="detail-label">Specialization</div>
                            <div className="detail-value">{specialization}</div>
                        </div>
                        {/* <div className="info-detail">
                            <div className="detail-label">Experience</div>
                            <div className="detail-value">{experience}</div>
                        </div> */}
                    </div>
                </div>

                {/* *** RIGHT CARD: CONTACT INFO (BUTTON REMOVED) ***
                */}
                <div className="card-panel contact-stats">
                    <h2 className="panel-header">Contact Information</h2> 

                    <div className="contact-info-list">
                        <div className="contact-detail">
                            <FaPhone className="contact-icon" />
                            <div className="contact-text">
                                <span className="contact-value">{phone}</span>
                            </div>
                        </div>

                        <div className="contact-detail">
                            <FaEnvelope className="contact-icon" />
                            <div className="contact-text">
                                <span className="contact-value-email">{email}</span>
                            </div>
                        </div>
                    </div>
                    
                    {/* The leave button is REMOVED from here */}
                </div>
            </div> 
            {/* End of profile-content-grid */}

            {/* ⭐ NEW: Leave Button Container (Outside the grid) */}
            {isDoctor && (
                <div className="leave-action-container">
                    <button
                        className="primary-btn apply-leave-btn"
                        onClick={() => setIsLeaveModalOpen(true)}
                        disabled={isLoading}
                    >
                        <FaCalendarAlt size={14} style={{ marginRight: '8px' }} /> 
                        Apply for Leave
                    </button>
                </div>
            )}
            {/* ---------------------------------------------------- */}

            {/* NEW: Leave Modal (Ensure this remains at the bottom) */}
            <LeaveFormModal
                isOpen={isLeaveModalOpen}
                onClose={() => setIsLeaveModalOpen(false)}
                onSubmit={handleLeaveSubmit}
                doctorEmail={email}
                requestedByEmail={user?.email || ''}
            />
        </div>
    );
};
export default Profile;