import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Home from './pages/Home';
import Login from './pages/Login';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import ListCertificates from './pages/admin/ListCertificates';
import DetailCertificate from './pages/admin/DetailCertificate';
import UploadCertificate from './pages/admin/UploadCertificate';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Rute Publik */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />

          {/* Rute Terproteksi (Admin Area) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="upload" element={<UploadCertificate />} />
            <Route path="list" element={<ListCertificates />} />
            <Route path="detail/:id" element={<DetailCertificate />} />
          </Route>

          {/* Fallback Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
