// src/App.js
// Complete integrated App.js with Messaging, Review System, and Password Reset

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Layouts
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPassword from './pages/Forgotpassword';
import BusinessListPage from './pages/BusinessListPage';
import PostDetailPage from './pages/PostDetailPage';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import BusinessOwnerDashboard from './pages/dashboard/BusinessOwnerDashboard';
import InvestorDashboard from './pages/dashboard/InvestorDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import SuperAdminDashboard from './pages/dashboard/SuperAdminDashboard';
import CreatePost from './pages/dashboard/CreatePost';
import PendingPosts from './pages/dashboard/PendingPosts';
import ReviewHistory from './pages/dashboard/ReviewHistory';
import ManageAdmins from './pages/dashboard/ManageAdmins';
import ImpactDashboard from './pages/dashboard/ImpactDashboard';
import EditPost from './pages/dashboard/EditPost';

// Messaging & Review System Components
import Messages from './components/Messages';
import ReviewsManagement from './pages/dashboard/ReviewsManagement';
import NotificationsPage from './pages/dashboard/NotificationsPage';

// Route Protection
import ProtectedRoute from './components/routing/ProtectedRoute';

// Context
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-grow">
            <Routes>
              {/* ========================================
                  PUBLIC ROUTES
                  ======================================== */}
              
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/businesses" element={<BusinessListPage />} />
              <Route path="/post/:id" element={<PostDetailPage />} />

              {/* ========================================
                  DASHBOARD ROUTES
                  ======================================== */}
              
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              
              {/* ========================================
                  MESSAGING SYSTEM ROUTES
                  ======================================== */}
              
              {/* Messages - Available to Investors and Business Owners */}
              <Route 
                path="/dashboard/messages" 
                element={
                  <ProtectedRoute roles={['investor', 'business_owner']}>
                    <Messages />
                  </ProtectedRoute>
                } 
              />

              {/* Notifications - Available to All Authenticated Users */}
              <Route 
                path="/dashboard/notifications" 
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                } 
              />

              {/* ========================================
                  REVIEW SYSTEM ROUTES
                  ======================================== */}
              
              {/* Review Management - Admin and SuperAdmin Only */}
              <Route 
                path="/dashboard/pending-reviews" 
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <ReviewsManagement />
                  </ProtectedRoute>
                } 
              />

              {/* ========================================
                  BUSINESS OWNER ROUTES
                  ======================================== */}
              
              <Route 
                path="/dashboard/business" 
                element={
                  <ProtectedRoute roles={['business_owner']}>
                    <BusinessOwnerDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/create-post" 
                element={
                  <ProtectedRoute roles={['business_owner']}>
                    <CreatePost />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/edit-post" 
                element={
                  <ProtectedRoute roles={['business_owner']}>
                    <EditPost />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/business/impact" 
                element={
                  <ProtectedRoute roles={['business_owner']}>
                    <ImpactDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* ========================================
                  INVESTOR ROUTES
                  ======================================== */}
              
              <Route 
                path="/dashboard/investor" 
                element={
                  <ProtectedRoute roles={['investor']}>
                    <InvestorDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/investor/impact" 
                element={
                  <ProtectedRoute roles={['investor']}>
                    <ImpactDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* ========================================
                  ADMIN ROUTES
                  ======================================== */}
              
              <Route 
                path="/dashboard/admin" 
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/pending-posts" 
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <PendingPosts />
                  </ProtectedRoute>
                } 
              />

              {/* ========================================
                  SUPER ADMIN ROUTES
                  ======================================== */}
              
              <Route 
                path="/dashboard/superadmin" 
                element={
                  <ProtectedRoute roles={['superadmin']}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/review-history" 
                element={
                  <ProtectedRoute roles={['superadmin']}>
                    <ReviewHistory />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/dashboard/manage-admins" 
                element={
                  <ProtectedRoute roles={['superadmin']}>
                    <ManageAdmins />
                  </ProtectedRoute>
                } 
              />

              {/* Admin/SuperAdmin Impact Dashboard */}
              <Route 
                path="/dashboard/impact" 
                element={
                  <ProtectedRoute roles={['admin', 'superadmin']}>
                    <ImpactDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
          
          {/* Toast Notifications */}
          <ToastContainer 
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={true}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;