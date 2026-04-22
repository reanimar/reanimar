import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";

import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";

import DashboardLayout from "@/components/DashboardLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

// Admin pages
import AdminOverview from "@/pages/admin/Overview";
import AdminBookings from "@/pages/admin/Bookings";
import ServiceCenters from "@/pages/admin/ServiceCenters";
import Pincodes from "@/pages/admin/Pincodes";
import Services from "@/pages/admin/Services";
import Products from "@/pages/admin/Products";
import StaffPage from "@/pages/admin/Staff";
import Customers from "@/pages/admin/Customers";
import Invoices from "@/pages/admin/Invoices";
import Feedback from "@/pages/admin/Feedback";
import Analytics from "@/pages/admin/Analytics";

// Staff
import StaffJobs from "@/pages/staff/Jobs";

// Customer
import CustomerDashboard from "@/pages/customer/Dashboard";
import CustomerServices from "@/pages/customer/Services";
import BookService from "@/pages/customer/BookService";
import MyBookings from "@/pages/customer/MyBookings";

// Shared
import InvoicesList from "@/pages/shared/InvoicesList";

function HomeRedirect() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (user) return <Navigate to={`/${user.role}`} replace />;
  return <Landing />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<AdminOverview />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="service-centers" element={<ServiceCenters />} />
            <Route path="pincodes" element={<Pincodes />} />
            <Route path="services" element={<Services />} />
            <Route path="products" element={<Products />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="customers" element={<Customers />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="feedback" element={<Feedback />} />
            <Route path="analytics" element={<Analytics />} />
          </Route>

          {/* Staff */}
          <Route path="/staff" element={<ProtectedRoute roles={["staff"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<StaffJobs />} />
            <Route path="invoices" element={<InvoicesList />} />
          </Route>

          {/* Customer */}
          <Route path="/customer" element={<ProtectedRoute roles={["customer"]}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<CustomerDashboard />} />
            <Route path="services" element={<CustomerServices />} />
            <Route path="book" element={<BookService />} />
            <Route path="bookings" element={<MyBookings />} />
            <Route path="invoices" element={<InvoicesList />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
    </AuthProvider>
  );
}

export default App;
