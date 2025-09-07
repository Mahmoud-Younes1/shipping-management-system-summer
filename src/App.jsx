// ------------------------------------------------------------------
// FILE: src/App.jsx
// ------------------------------------------------------------------

import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ShipmentsDashboard from './pages/ShipmentsDashboard';
import TrackingPage from './pages/TrackingPage';
import ManifestPage from './pages/ManifestPage';
import CreateTripPage from './pages/CreateTripPage';
import TripDetailsPage from './pages/TripDetailsPage';
import ShipmentsManagementPage from './pages/ShipmentsManagementPage';
import AddShipmentPage from './pages/AddShipmentPage';

import VehiclesManagementPage from './pages/VehiclesManagementPage';
import TripsManagementPage from './pages/TripsManagementPage';
import DriversManagementPage from './pages/DriversManagementPage';
import DriverCommissionsPage from './pages/DriverCommissionsPage';

import NotFoundPage from './pages/NotFoundPage';


function PublicLayout({ children }) {
  const { user, role } = useAuth();
  return (
    <>
      <Navbar user={user} role={role} />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function ProtectedRoute({ children, allowedRoles }) {
  const { user, role, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}


export default function App() {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
        <Route path="/track/:shipmentId" element={<PublicLayout><TrackingPage /></PublicLayout>} />
        <Route path="/track" element={<PublicLayout><TrackingPage /></PublicLayout>} />

        {/* Auth Routes (Login/Signup) */}
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
        
        {/* Protected Employee Routes */}
        <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['employee']}><ShipmentsDashboard user={user} role={role} /></ProtectedRoute>} />
        <Route path="/manifests" element={<ProtectedRoute allowedRoles={['employee']}><ManifestPage /></ProtectedRoute>} />
        <Route path="/create-trip" element={<ProtectedRoute allowedRoles={['employee']}><CreateTripPage /></ProtectedRoute>} />
        <Route path="/trips" element={<ProtectedRoute allowedRoles={['employee']}><TripsManagementPage /></ProtectedRoute>} />
        <Route path="/trip/:tripId" element={<ProtectedRoute allowedRoles={['employee']}><TripDetailsPage /></ProtectedRoute>} />
        
        {/* Shipments Management Routes */}
        <Route path="/shipments" element={<ProtectedRoute allowedRoles={['employee']}><ShipmentsManagementPage /></ProtectedRoute>} />
        <Route path="/add-shipment" element={<ProtectedRoute allowedRoles={['employee']}><AddShipmentPage /></ProtectedRoute>} />
        <Route path="/edit-shipment/:shipmentId" element={<ProtectedRoute allowedRoles={['employee']}><AddShipmentPage /></ProtectedRoute>} />
        
        {/* Vehicles Management Routes */}
        <Route path="/vehicles" element={<ProtectedRoute allowedRoles={['employee']}><VehiclesManagementPage /></ProtectedRoute>} />
        
        {/* Drivers Management Routes */}
        <Route path="/drivers" element={<ProtectedRoute allowedRoles={['employee']}><DriversManagementPage /></ProtectedRoute>} />
        <Route path="/driver-commissions" element={<ProtectedRoute allowedRoles={['employee']}><DriverCommissionsPage /></ProtectedRoute>} />
        
        {/* Accounting System Routes */}
        



              {/* Catch-all 404 Route */}
      <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
      </Routes>
  );
}
