import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { LocationProvider } from './context/LocationContext';
import PublicLayout from './components/PublicLayout';
import HospitalLayout from './components/HospitalLayout';
import SuperLayout from './components/SuperLayout';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import SosPage from './pages/SosPage';
import SearchPage from './pages/SearchPage';
import HospitalDetailPage from './pages/HospitalDetailPage';
import BloodSearchPage from './pages/BloodSearchPage';
import LoginPage from './pages/LoginPage';
import RequestTrackingPage from './pages/RequestTrackingPage';
import DevInboxPage from './pages/DevInboxPage';

import HospitalOverviewPage from './pages/hospital/HospitalOverviewPage';
import HospitalResourcesPage from './pages/hospital/HospitalResourcesPage';
import HospitalBloodPage from './pages/hospital/HospitalBloodPage';
import HospitalDepartmentsPage from './pages/hospital/HospitalDepartmentsPage';
import HospitalStaffPage from './pages/hospital/HospitalStaffPage';
import HospitalProfilePage from './pages/hospital/HospitalProfilePage';
import HospitalRequestsPage from './pages/hospital/HospitalRequestsPage';
import HospitalReferralsPage from './pages/hospital/HospitalReferralsPage';

import SuperOverviewPage from './pages/super/SuperOverviewPage';
import SuperHospitalsPage from './pages/super/SuperHospitalsPage';
import SuperUsersPage from './pages/super/SuperUsersPage';
import SuperAuditPage from './pages/super/SuperAuditPage';
import SuperSettingsPage from './pages/super/SuperSettingsPage';
import SuperReportsPage from './pages/super/SuperReportsPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <LocationProvider>
          <BrowserRouter>
            <Routes>
              {/* Login */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dev-inbox" element={<DevInboxPage />} />

              {/* Hospital Admin / Staff */}
              <Route
                path="/hospital"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
                    <HospitalLayout><HospitalOverviewPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/resources"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
                    <HospitalLayout><HospitalResourcesPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/blood"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
                    <HospitalLayout><HospitalBloodPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/requests"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
                    <HospitalLayout><HospitalRequestsPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/referrals"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
                    <HospitalLayout><HospitalReferralsPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/departments"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN']}>
                    <HospitalLayout><HospitalDepartmentsPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/staff"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN']}>
                    <HospitalLayout><HospitalStaffPage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/hospital/profile"
                element={
                  <ProtectedRoute roles={['HOSPITAL_ADMIN']}>
                    <HospitalLayout><HospitalProfilePage /></HospitalLayout>
                  </ProtectedRoute>
                }
              />

              {/* Super Admin */}
              <Route
                path="/super"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperOverviewPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super/hospitals"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperHospitalsPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super/reports"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperReportsPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super/users"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperUsersPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super/audit"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperAuditPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super/settings"
                element={
                  <ProtectedRoute roles={['SUPER_ADMIN']}>
                    <SuperLayout><SuperSettingsPage /></SuperLayout>
                  </ProtectedRoute>
                }
              />

              {/* Public */}
              <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
              <Route path="/sos" element={<PublicLayout><SosPage /></PublicLayout>} />
              <Route path="/search" element={<PublicLayout><SearchPage /></PublicLayout>} />
              <Route path="/hospital/:slug" element={<PublicLayout><HospitalDetailPage /></PublicLayout>} />
              <Route path="/blood" element={<PublicLayout><BloodSearchPage /></PublicLayout>} />
              <Route path="/request/:code" element={<PublicLayout><RequestTrackingPage /></PublicLayout>} />
              <Route path="*" element={<PublicLayout><HomePage /></PublicLayout>} />
            </Routes>
          </BrowserRouter>
        </LocationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
