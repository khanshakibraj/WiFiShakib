/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AppLayout from './layouts/AppLayout';
import Dashboard from './pages/Dashboard';
import Rooms from './pages/Rooms';
import Customers from './pages/Customers';
import PaymentsList from './pages/PaymentsList';
import AddPayment from './pages/AddPayment';
import PaymentDetails from './pages/PaymentDetails';
import History from './pages/History';
import Reports from './pages/Reports';
import Balance from './pages/Balance';
import Renew from './pages/Renew';
import UpdateLogs from './pages/UpdateLogs';
import CustomerPortal from './pages/CustomerPortal';
import Receipt from './pages/Receipt';
import Broadcast from './pages/Broadcast';
import Expenses from './pages/Expenses';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        {/* Public Routes */}
        <Route path="/portal" element={<CustomerPortal />} />
        <Route path="/receipt/:id" element={<Receipt />} />
        <Route path="/customer" element={<CustomerPortal />} />

        {/* Admin Routes */}
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="rooms" element={<Rooms />} />
          <Route path="customers" element={<Customers />} />
          <Route path="payments" element={<PaymentsList />} />
          <Route path="payments/add" element={<AddPayment />} />
          <Route path="payments/:id" element={<PaymentDetails />} />
          <Route path="history" element={<History />} />
          <Route path="balance" element={<Balance />} />
          <Route path="reports" element={<Reports />} />
          <Route path="renew" element={<Renew />} />
          <Route path="logs" element={<UpdateLogs />} />
          <Route path="broadcast" element={<Broadcast />} />
          <Route path="settings" element={<Settings />} />
          <Route path="expenses" element={<Expenses />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

