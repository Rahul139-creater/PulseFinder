import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { LocationProvider } from './context/LocationContext';
import PublicLayout from './components/PublicLayout';
import HospitalLayout from './components/HospitalLayout';
import SuperLayout from './components/SuperLayout';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';

import HomePage from './pages/HomePage';
import SosPage from './pages/SosPage';
import SearchPage from './pages/SearchPage';
import HospitalDetailPage from './pages/HospitalDetailPage';
import BloodSearchPage from './pages/BloodSearchPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyOtpPage from './pages/VerifyOtpPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import AccountPage from './pages/AccountPage';
import RequestTrackingPage from './pages/RequestTrackingPage';
import DevInboxPage from './pages/DevInboxPage';
import DonatePage from './pages/DonatePage';
import AmbulanceTrackPage from './pages/AmbulanceTrackPage';
import DisasterBoardPage from './pages/DisasterBoardPage';
import RegisterHospitalPage from './pages/RegisterHospitalPage';
import NotFoundPage from './pages/NotFoundPage';

import HospitalOverviewPage from './pages/hospital/HospitalOverviewPage';
import HospitalResourcesPage from './pages/hospital/HospitalResourcesPage';
import HospitalBloodPage from './pages/hospital/HospitalBloodPage';
import HospitalDepartmentsPage from './pages/hospital/HospitalDepartmentsPage';
import HospitalStaffPage from './pages/hospital/HospitalStaffPage';
import HospitalProfilePage from './pages/hospital/HospitalProfilePage';
import HospitalRequestsPage from './pages/hospital/HospitalRequestsPage';
import HospitalReferralsPage from './pages/hospital/HospitalReferralsPage';
import HospitalAnalyticsPage from './pages/hospital/HospitalAnalyticsPage';

import SuperOverviewPage from './pages/super/SuperOverviewPage';
import SuperHospitalsPage from './pages/super/SuperHospitalsPage';
import SuperUsersPage from './pages/super/SuperUsersPage';
import SuperAuditPage from './pages/super/SuperAuditPage';
import SuperSettingsPage from './pages/super/SuperSettingsPage';
import SuperReportsPage from './pages/super/SuperReportsPage';
import SuperAnalyticsPage from './pages/super/SuperAnalyticsPage';

function PublicShell() {
  return (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  );
}

function HospitalShell() {
  return (
    <ProtectedRoute roles={['HOSPITAL_ADMIN', 'HOSPITAL_STAFF']}>
      <HospitalLayout>
        <Outlet />
      </HospitalLayout>
    </ProtectedRoute>
  );
}

function HospitalAdminOnly() {
  return (
    <ProtectedRoute roles={['HOSPITAL_ADMIN']}>
      <Outlet />
    </ProtectedRoute>
  );
}

function SuperShell() {
  return (
    <ProtectedRoute roles={['SUPER_ADMIN']}>
      <SuperLayout>
        <Outlet />
      </SuperLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <LocationProvider>
          <BrowserRouter>
            <Routes>
              {/* Guest-Only Auth Routes */}
              <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
              <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
              <Route path="/verify-otp" element={<GuestRoute><VerifyOtpPage /></GuestRoute>} />

              {/* OAuth Callbacks */}
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/auth/google/callback" element={<AuthCallbackPage />} />

              {/* Dev Mock Inbox */}
              <Route path="/dev-inbox" element={<DevInboxPage />} />

              {/* Hospital Admin / Staff Portal */}
              <Route path="/hospital" element={<HospitalShell />}>
                <Route index element={<HospitalOverviewPage />} />
                <Route path="resources" element={<HospitalResourcesPage />} />
                <Route path="blood" element={<HospitalBloodPage />} />
                <Route path="requests" element={<HospitalRequestsPage />} />
                <Route path="referrals" element={<HospitalReferralsPage />} />
                <Route path="analytics" element={<HospitalAnalyticsPage />} />
                <Route element={<HospitalAdminOnly />}>
                  <Route path="departments" element={<HospitalDepartmentsPage />} />
                  <Route path="staff" element={<HospitalStaffPage />} />
                  <Route path="profile" element={<HospitalProfilePage />} />
                </Route>
              </Route>

              {/* Super Admin Portal */}
              <Route path="/super" element={<SuperShell />}>
                <Route index element={<SuperOverviewPage />} />
                <Route path="hospitals" element={<SuperHospitalsPage />} />
                <Route path="reports" element={<SuperReportsPage />} />
                <Route path="analytics" element={<SuperAnalyticsPage />} />
                <Route path="users" element={<SuperUsersPage />} />
                <Route path="audit" element={<SuperAuditPage />} />
                <Route path="settings" element={<SuperSettingsPage />} />
              </Route>

              {/* Public & Authenticated User Routes */}
              <Route element={<PublicShell />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/sos" element={<SosPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/hospital/:slug" element={<HospitalDetailPage />} />
                <Route path="/blood" element={<BloodSearchPage />} />
                <Route path="/donate" element={<DonatePage />} />
                <Route path="/ambulance/:id" element={<AmbulanceTrackPage />} />
                <Route path="/disaster" element={<DisasterBoardPage />} />
                <Route path="/request/:code" element={<RequestTrackingPage />} />
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <AccountPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/register-hospital"
                  element={
                    <ProtectedRoute>
                      <RegisterHospitalPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </LocationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
