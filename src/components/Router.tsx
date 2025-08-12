import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from './Layout/Layout';
import { LoginForm } from './Auth/LoginForm';
import { RegisterForm } from './Auth/RegisterForm';
import { AdminDashboard } from './Admin/AdminDashboard';
import { CatchmentAreasPage } from './Admin/CatchmentAreasPage';
import { VendorsPage } from './Admin/VendorsPage';
import { ApplicationsPage } from './Admin/ApplicationsPage';
import { SearchPage } from './Admin/SearchPage';
import { SettingsPage } from './Admin/SettingsPage';
import { RevenueTrackingPage } from './Admin/RevenueTrackingPage';
import { AlertsPage } from './Admin/AlertsPage';
import { VendorDashboard } from './Vendor/VendorDashboard';
import { ApplyPage } from './Vendor/ApplyPage';
import { ApplicationsPage as VendorApplicationsPage } from './Vendor/ApplicationsPage';
import { PaymentPage } from './Vendor/PaymentPage';
import { RenewalsPage } from './Vendor/RenewalsPage';
import { PaymentsPage } from './Vendor/PaymentsPage';

const ProtectedRoute: React.FC<{ 
  children: React.ReactNode; 
  allowedRoles?: ('admin' | 'vendor')[] 
}> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles && !allowedRoles.includes(user.user_type)) {
    return <Navigate to={user.user_type === 'admin' ? '/admin' : '/vendor'} />;
  }

  return <>{children}</>;
};

export const Router: React.FC = () => {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to={user.user_type === 'admin' ? '/admin' : '/vendor'} /> : <LoginForm />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/vendor" /> : <RegisterForm />}
        />
        
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/catchment-areas"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <CatchmentAreasPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/vendors"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <VendorsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/applications"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <ApplicationsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/search"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <SearchPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <SettingsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/revenue"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <RevenueTrackingPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/admin/alerts"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <AlertsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <VendorDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor/apply"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <ApplyPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor/applications"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <VendorApplicationsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor/payment"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <PaymentPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor/payments"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <PaymentsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/vendor/renewals"
          element={
            <ProtectedRoute allowedRoles={['vendor']}>
              <Layout>
                <RenewalsPage />
              </Layout>
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/"
          element={
            user ? (
              <Navigate to={user.user_type === 'admin' ? '/admin' : '/vendor'} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
};