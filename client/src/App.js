import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './components/AuthPage';
import ChatApp  from './components/ChatApp';
import './App.css';

function AppContent() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="app-loading">
      <div className="loading-brand">
        <span className="brand-bolt-lg">⚡</span>
        <h1>Volt Chat</h1>
      </div>
      <div className="loading-bar"><div className="loading-bar-fill" /></div>
    </div>
  );
  return user ? <ChatApp /> : <AuthPage />;
}

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}
