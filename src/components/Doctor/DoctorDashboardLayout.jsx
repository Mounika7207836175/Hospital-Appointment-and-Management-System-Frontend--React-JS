import React, { useState, useEffect, useCallback } from 'react'; 
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { UserCircle } from 'lucide-react'; 
import './DoctorDashboardLayout.css'; 
import './PatientHistory.css';
import { useAuth } from '../../context/AuthContext';
import { useRoleService } from '../../services/RoleService'; 

const DoctorDashboardLayout = () => {
  const navigate = useNavigate();
  
  const { user, isAuthenticated, logout } = useAuth(); 
  const { getProfileDetails } = useRoleService();
  
  const [doctorInfo, setDoctorInfo] = useState({ 
    fullName: 'Loading...', 
    specialization: '...', 
    doctorId: '...' 
  });

  const fetchInfo = useCallback(async (userIdentifier, userRole) => {
    try {
      const data = await getProfileDetails(userIdentifier, userRole);
      setDoctorInfo({
        fullName: data.fullName || 'No Name',
        specialization: data.specialization || data.role, 
        doctorId: data.id || 'N/A', 
      });
    } catch (error) {
      console.error("Failed to fetch layout info:", error);
      setDoctorInfo(prev => ({ ...prev, fullName: 'Error Loading' }));
    }
  }, [getProfileDetails]);

  useEffect(() => {
    const userIdentifier = user?.email; 
    const userRole = user?.role; 
    
    if (userIdentifier && userRole && isAuthenticated) {
      fetchInfo(userIdentifier, userRole);
    } else if (!isAuthenticated) {
      navigate('/sign-in'); 
    }
  }, [user, isAuthenticated, navigate, fetchInfo]);

  const tabs = [
    { name: "Today's Appointments", path: '/doctor/appointments' },
    { name: 'Patient History', path: '/doctor/history' },
    { name: 'Profile', path: '/doctor/profile' }
  ];

  const handleSignOut = () => {
    if (logout) logout(); 
    navigate('/sign-in'); 
  };

  return (
    <div className="doctor-page-container">
      <div className="doctor-layout-navbar"> 
        <div className="navbar-left">
          <div className="nav-links">
            {tabs.map((tab) => (
              <NavLink
                key={tab.name}
                to={tab.path}
                className={({ isActive }) => (isActive ? 'active' : '')} 
              >
                {tab.name}
              </NavLink>
            ))}
          </div>
        </div>

        <div className="navbar-right">
          <UserCircle size={32} color="#00796b" /> 
          <div className="profile-info">
            <span>{doctorInfo.fullName}</span> 
            <small>{doctorInfo.specialization} (ID: {doctorInfo.doctorId})</small> 
          </div>
          <button className="signout-btn" onClick={handleSignOut}>Sign Out</button>
        </div>
      </div>

      <main className="content-area">
        <Outlet />
      </main>
      
      <div className="help-icon">?</div>
    </div>
  );
};

export default DoctorDashboardLayout;
