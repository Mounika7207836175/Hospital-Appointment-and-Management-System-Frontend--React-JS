import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import { useAuth } from './context/AuthContext.jsx';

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

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/sign-in" replace />;
};

function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={
            <>
              <Header />
              <WelcomePage />
              <Footer />
            </>
          }
        />
        <Route path="/register-page" element={<Register />} />
        <Route path="/sign-in" element={<SignIn />} />

        {/* Patient Routes */}
        <Route
          path="/patient"
          element={
            <ProtectedRoute>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/book-appointment"
          element={
            <ProtectedRoute>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/appointments"
          element={
            <ProtectedRoute>
              <UpcomingAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patient/medical-records"
          element={
            <ProtectedRoute>
              <InternalLayout>
                <MedicalRecord />
              </InternalLayout>
            </ProtectedRoute>
          }
        />

        {/* Staff Routes */}
        <Route
          path="/staff"
          element={
            <InternalLayout>
              <StaffDashboard />
            </InternalLayout>
          }
        />
        <Route path="/staff/patients" element={<StaffPatientDashboard />} />
        <Route path="/staff/records" element={<MedicalRecords />} />
        <Route path="/staff/appointments" element={<AppointmentModel/>} />
        <Route
          path="/staff/prescriptions"
          element={
            <InternalLayout>
              {/* Add Component Here */}
            </InternalLayout>
          }
        />

        {/* Doctor & Admin Nested Routes */}
        <Route element={<Layout />}>
          <Route path="/home" element={<h1>Welcome Home Page</h1>} />

          {/* Doctor Dashboard */}
          <Route path="/doctor" element={<DoctorDashboardLayout />}>
            <Route index element={<Navigate to="appointments" replace />} />
            <Route path="appointments" element={<TodayAppointments />} />
            <Route path="history" element={<PatientHistory />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          {/* Admin Dashboard */}
          <Route path="/admin" element={<AdminDashboardLayout />}>
            {/* Add admin-specific nested routes here */}
          </Route>

          {/* 404 Page Fallback */}
          <Route path="*" element={<h1>404 - Page Not Found</h1>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;