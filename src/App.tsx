/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/AuthContext';
import { Layout } from './components/Layout';
import { Timetable } from './components/Timetable';
import { PersonalSchedule } from './components/PersonalSchedule';
import { ActivityLogs } from './components/ActivityLogs';
import { LogIn } from 'lucide-react';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  return <Layout>{children}</Layout>;
};

const LoginPage: React.FC = () => {
  const { login, user, loading } = useAuth();
  
  if (loading) return null;
  if (user) return <Navigate to="/" />;

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-blue-900 overflow-hidden relative">
      {/* Decorative Background */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-white rounded-full blur-[120px]" />
      </div>

      <div className="bg-white p-12 rounded-[40px] shadow-2xl w-full max-w-md text-center space-y-8 relative z-10 animate-in zoom-in-95 duration-500">
        <div className="w-24 h-24 bg-blue-50 rounded-[32px] flex items-center justify-center mx-auto shadow-inner">
          <LogIn className="w-10 h-10 text-blue-900" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">欢迎回来</h1>
          <p className="text-slate-500 font-medium">请登录以管理您的排班日程</p>
        </div>

        <button
          onClick={login}
          className="w-full py-4 bg-blue-900 hover:bg-blue-800 text-white rounded-2xl text-lg font-black shadow-xl shadow-blue-900/20 transition-all active:scale-95 flex items-center justify-center gap-3"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          使用 Google 登录
        </button>
        
        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest pt-4">
          Daycare Management System v2.0
        </p>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><Timetable /></ProtectedRoute>} />
          <Route path="/my-schedule" element={<ProtectedRoute><PersonalSchedule /></ProtectedRoute>} />
          <Route path="/logs" element={<ProtectedRoute><ActivityLogs /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

