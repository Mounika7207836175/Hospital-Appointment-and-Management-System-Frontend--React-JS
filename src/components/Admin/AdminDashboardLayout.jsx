import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // Import useNavigate
import './AdminDashboardLayout.css';
 
const getInitials = (name) => {
  if (!name) return '';
  const parts = String(name).trim().split(/\s+/);
  return (parts[0][0] + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
};
 
const BASE_URL = 'https://localhost:7243';
 
const AdminDashboardLayout = () => {
  const [activeTab, setActiveTab] = useState('pendingDoctors');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
 
  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [pendingStaff, setPendingStaff] = useState([]);
 
  const navigate = useNavigate(); // Initialize navigate
 
  //  Logout handler
  const handleLogout = () => {
    // Clear any auth tokens or session data if needed
    localStorage.removeItem('authToken'); // Example
    navigate('/sign-in'); // Redirect to Sign-In page
  };
 
  // Tab configuration
  const tabCfg = useMemo(() => {
    if (activeTab === 'pendingDoctors') {
      return {
        label: 'Doctors',
        listUrl: `${BASE_URL}/api/doctors/pending`,
        approveUrl: (id) => `${BASE_URL}/api/doctors/${id}/approve`,
        idKey: 'doctorId',
      };
    }
    return {
      label: 'Staff',
      listUrl: `${BASE_URL}/api/Staff/pending`,
      approveUrl: (id) => `${BASE_URL}/api/Staff/${id}/approve`,
      idKey: 'staffId',
    };
  }, [activeTab]);
 
  const currentRows = activeTab === 'pendingDoctors' ? pendingDoctors : pendingStaff;
 
  // Fetch function
  const fetchPending = async (which) => {
    const cfg =
      which === 'pendingDoctors'
        ? { url: `${BASE_URL}/api/doctors/pending`, sink: setPendingDoctors }
        : { url: `${BASE_URL}/api/Staff/pending`, sink: setPendingStaff };
 
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch(cfg.url);
      if (!res.ok) throw new Error(`Fetch failed (${res.status})`);
      const data = await res.json();
      cfg.sink(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };
 
  // Load both initially
  useEffect(() => {
    (async () => {
      await Promise.all([fetchPending('pendingDoctors'), fetchPending('pendingStaff')]);
    })();
  }, []);
 
  // Refetch when tab changes
  useEffect(() => {
    fetchPending(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);
 
  // Approve action
  const handleApprove = async (row) => {
    const id = row?.[tabCfg.idKey];
    if (!id) return alert('Missing ID');
    try {
      const res = await fetch(tabCfg.approveUrl(id), { method: 'PUT' });
      if (!res.ok) throw new Error(`Approve failed (${res.status})`);
      await Promise.all([fetchPending('pendingDoctors'), fetchPending('pendingStaff')]);
    } catch (e) {
      console.error(e);
      alert('Error approving record');
    }
  };
 
  const summaryCards = [
    {
      key: 'pendingDoctors',
      label: 'Pending Doctors',
      count: pendingDoctors.length,
      icon: '⏳',
      bgColor: '#fff8e1',
      iconColor: '#fbc02d',
    },
    {
      key: 'pendingStaff',
      label: 'Pending Staff',
      count: pendingStaff.length,
      icon: '⏳',
      bgColor: '#fff8e1',
      iconColor: '#fbc02d',
    },
  ];
 
  return (
    <div className="admin-dashboard">
      <header className="dashboard-header">
        <h2>Admin Dashboard</h2>
        <p>Manage doctor and staff approvals</p>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>
 
      {/* Summary cards */}
      <div className="summary-cards">
        {summaryCards.map((card) => (
          <button
            key={card.key}
            className={`summary-card ${activeTab === card.key ? 'active' : ''}`}
            onClick={() => {
              if (card.key === 'pendingDoctors' || card.key === 'pendingStaff') setActiveTab(card.key);
            }}
          >
            <div className="card-content">
              <div className="card-text">
                <span className="card-label">{card.label}</span>
                <span className="card-count">{card.count}</span>
              </div>
              <div className="card-icon-circle" style={{ backgroundColor: card.bgColor }}>
                <span className="card-icon" style={{ color: card.iconColor }}>
                  {card.icon}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
 
      {/* Approval table */}
      <section className="approval-section">
        <h3>{activeTab === 'pendingDoctors' ? 'Pending Doctors' : 'Pending Staff'}</h3>
        <p>Review and approve {activeTab === 'pendingDoctors' ? 'doctor' : 'staff'} registrations</p>
 
        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === 'pendingDoctors' ? 'active' : ''}`}
            onClick={() => setActiveTab('pendingDoctors')}
          >
            Doctors
          </button>
          <button
            className={`tab-btn ${activeTab === 'pendingStaff' ? 'active' : ''}`}
            onClick={() => setActiveTab('pendingStaff')}
          >
            Staff
          </button>
        </div>
 
        <div className="table-container">
          {isLoading && <p>Loading...</p>}
          {error && <p style={{ color: 'red' }}>Error: {error}</p>}
 
          {!isLoading && !error && (
            <table className="approval-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>{activeTab === 'pendingDoctors' ? 'Specialization' : 'Role / Dept'}</th>
                  <th>{activeTab === 'pendingDoctors' ? 'Year of Reg.' : 'Year'}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentRows.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', opacity: 0.7 }}>
                      No pending {tabCfg.label.toLowerCase()}.
                    </td>
                  </tr>
                )}
 
                {currentRows.map((row) => {
                  const id = row?.[tabCfg.idKey];
                  const email = row?.email || row?.userEmail || '-';
                  const name = row?.fullName || row?.name || email || '-';
                  const thirdCol =
                    activeTab === 'pendingDoctors'
                      ? row?.specialization || '-'
                      : row?.role || row?.department || '-';
                  const yearCol =
                    activeTab === 'pendingDoctors'
                      ? row?.yearOfRegistration || '-'
                      : row?.year || row?.yearOfJoining || '-';
 
                  return (
                    <tr key={`${tabCfg.idKey}-${id}`}>
                      <td>
                        <div className="name-cell">
                          <span className="avatar">{getInitials(name)}</span>
                          <div>
                            <strong>{name}</strong>
                            <small>{activeTab === 'pendingDoctors' ? 'Doctor' : 'Staff'}</small>
                          </div>
                        </div>
                      </td>
                      <td>{email}</td>
                      <td>{thirdCol}</td>
                      <td>{yearCol}</td>
                      <td>
                        <button className="approve-btn" onClick={() => handleApprove(row)}>
                          Approve
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
 
export default AdminDashboardLayout