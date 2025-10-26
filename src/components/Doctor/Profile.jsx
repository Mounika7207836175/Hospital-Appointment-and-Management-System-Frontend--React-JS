import React, { useState, useEffect, useCallback } from 'react';
import './Profile.css';
import './DoctorDashboardLayout.css';
import { FaPhone, FaEnvelope } from 'react-icons/fa'; // Removed FaEdit
// import EditDoctorProfileModal from './EditDoctorProfileModal'; // Removed modal import as button is gone
import { useAuth } from '../../context/AuthContext';
import { useRoleService } from '../../services/RoleService';
// import { useDoctorUpdateService } from '../../services/doctorUpdateService'; // Removed update service as button is gone

// Removed StatBox component as stats are removed
// const StatBox = ({ count, label, isPrimary }) => (
//   <div className={`profile-stat-box ${isPrimary ? 'stat-primary' : 'stat-secondary'}`}>
//     <span className="stat-count-profile">{count}</span>
//     <span className="stat-label-profile">{label}</span>
//   </div>
// );

const Profile = () => {
  const { user } = useAuth();
  const { getProfileDetails } = useRoleService();
  // const { updateProfile } = useDoctorUpdateService(); // Removed update service hook

  // const [isProfileModalOpen, setIsProfileModalOpen] = useState(false); // Removed modal state
  const [isLoading, setIsLoading] = useState(true);

  const [profileData, setProfileData] = useState({
    fullName: 'Loading...',
    specialization: '...',
    doctorId: '...',
    qualification: '...', // Still fetched but not displayed
    experience: '...',
    phone: 'N/A',
    email: '...',
    // stats: { totalPatients: '...', todayAppointments: '...' } // Removed stats from state
  });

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
        // stats: data.stats || { totalPatients: '0', todayAppointments: '0' } // Removed stats from update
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

  // Removed handleEditProfileClick, handleCloseProfileModal, and handleProfileSubmit handlers

  const { fullName, specialization, doctorId, /* qualification, */ experience, phone, email } = profileData; // Destructure without qualification and stats

  return (
    <div className="profile-page">
      <h1 className="page-title">Doctor Profile</h1>
      <p className="page-subtitle">Manage your professional information</p>

      <div className="profile-content-grid">
        <div className="card-panel professional-info">
          <h2 className="panel-header">Professional Information</h2>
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

            {/* Removed Qualification display */}
            {/* <div className="info-detail">
              <div className="detail-label">Qualification</div>
              <div className="detail-value">{qualification}</div>
            </div> */}

            <div className="info-detail">
              <div className="detail-label">Experience</div>
              <div className="detail-value">{experience}</div>
            </div>
          </div>
        </div>

        <div className="card-panel contact-stats">
          <h2 className="panel-header">Contact Information</h2> {/* Changed header to reflect content */}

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

          {/* Removed stats-container-profile and StatBox components */}
          {/* <div className="stats-container-profile">
            <StatBox count={stats.totalPatients} label="Total Patients" isPrimary={true} />
            <StatBox count={stats.todayAppointments} label="Today's Appointments" isPrimary={false} />
          </div> */}

          {/* Removed Edit Profile button */}
          {/* <button
            className="secondary-btn edit-profile-btn"
            onClick={handleEditProfileClick}
          >
            <FaEdit size={14} /> Edit Profile
          </button> */}
        </div>
      </div>

      {/* Removed EditDoctorProfileModal component */}
      {/* <EditDoctorProfileModal
        isOpen={isProfileModalOpen}
        onClose={handleCloseProfileModal}
        onSubmit={handleProfileSubmit}
        initialData={profileData}
      /> */}
    </div>
  );
};

export default Profile;