import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import { useAuth } from './context/AuthContext.jsx';
import TabSync from './components/TabSync.jsx'
// Public Components
import Header from './components/Layout/Header/Header';
import Footer from './components/Layout/Footer/Footer';
import WelcomePage from './components/WelcomePage/WelcomePage';
import Register from './components/Register/Register';
import SignIn from './components/SignIn/SignIn';
 
// Layouts
import Layout from './components/Layout/Layout';
import InternalLayout from './components/Layout/InternalLayout';
import DoctorDashboardLayout from './components/Doctor/DoctorDashboardLayout';
import AdminDashboardLayout from './components/Admin/AdminDashboardLayout';
 
// Patient Portal Components
import PatientDashboard from './components/PatientPortal/PatientDashboard';
import BookAppointmentPage from './components/BookAppointment/BookAppointmentPage';
import UpcomingAppointmentsPage from './components/UpcomingAppointments/UpcomingAppointmentsPage';
import MedicalRecord from './components/PatientMedicalRecords/MedicalRecord.jsx';
 
import StaffDashboard from './components/StaffPortal/StaffDashboard/StaffDashboard';
import StaffPatientDashboard from './components/StaffPortal/StaffPatientDashboard/StaffPatientDashboard';
import MedicalRecords from './components/StaffPortal/MedicalRecords/MedicalRecords';
import AppointmentModel from './components/StaffPortal/AppointmentBooking/AppointmentBooking.jsx';
 
// Doctor Components
import TodayAppointments from './components/Doctor/TodayAppointments';
import PatientHistory from './components/Doctor/PatientHistory';
// import Prescriptions from './components/Doctor/Prescriptions';
import Profile from './components/Doctor/Profile';
import PatientNavbar from './components/PatientPortal/PatientNavbar.jsx';
 
const ProtectedRoute = ({ children, requiredRoles }) => {
  const { isAuthenticated, user } = useAuth(); // Destructure 'user' to get the role

  if (!isAuthenticated) {
    // 1. Not authenticated: Redirect to sign-in
    return <Navigate to="/sign-in" replace />;
  }

  const userRole = user?.role; // Get the logged-in user's role

  if (requiredRoles && !requiredRoles.includes(userRole)) {
    console.warn(`Access Denied: User role ${userRole} tried to access a restricted page.`);
    
    // Fallback based on their role:
    let redirectPath = '/';
    if (userRole === 'Patient') redirectPath = '/patient';
    else if (userRole === 'Doctor') redirectPath = '/doctor';
    else if (userRole === 'Staff') redirectPath = '/staff';
    else if (userRole === 'admin') redirectPath = '/admin';
    
    return <Navigate to={redirectPath} replace state={{ from: window.location.pathname }} />;
  }

  return children;
};
 
function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Router>
      {/* <TabSync /> */}
      <Routes>
        <Route path="/" element={<> <Header /> <WelcomePage /> <Footer /> </>} />
        <Route path="/register-page" element={<Register />} />
        <Route path="/sign-in" element={<SignIn />} />
        
        <Route
          path="/patient"
          element={
            <ProtectedRoute requiredRoles={['Patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/book-appointment"
          element={
            <ProtectedRoute requiredRoles={['Patient']}>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/appointments"
          element={
            <ProtectedRoute requiredRoles={['Patient']}>
              <UpcomingAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/medical-records"
          element={
            <ProtectedRoute requiredRoles={['Patient']}>
              <InternalLayout>
                <MedicalRecord />
              </InternalLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/staff"
          element={
            <ProtectedRoute requiredRoles={['Staff']}>
              <InternalLayout>
                <StaffDashboard />
              </InternalLayout>
            </ProtectedRoute>
          }
        />
        <Route path="/staff/patients" element={<ProtectedRoute requiredRoles={['Staff']}><StaffPatientDashboard /></ProtectedRoute>} />
        <Route path="/staff/records" element={<ProtectedRoute requiredRoles={['Staff']}><MedicalRecords /></ProtectedRoute>} />
        <Route path="/staff/appointments" element={<ProtectedRoute requiredRoles={['Staff']}><AppointmentModel /></ProtectedRoute>} />
        <Route
          path="/staff/prescriptions"
          element={
            <ProtectedRoute requiredRoles={['Staff']}>
              <InternalLayout>
                {/* Add Component Here */}
              </InternalLayout>
            </ProtectedRoute>
          }
        />

        <Route element={<Layout />}>
          <Route path="/home" element={<h1>Welcome Home Page</h1>} />

          <Route path="/doctor" element={<ProtectedRoute requiredRoles={['Doctor']}><DoctorDashboardLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="appointments" replace />} />
            <Route path="appointments" element={<TodayAppointments />} />
            <Route path="history" element={<PatientHistory />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="/admin" element={<ProtectedRoute requiredRoles={['admin']}><AdminDashboardLayout /></ProtectedRoute>}>
          </Route>

          {/* 404 Page Fallback */}
          <Route path="*" element={<h1>404 - Page Not Found</h1>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;