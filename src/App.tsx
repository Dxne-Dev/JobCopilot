import React, { useState, useEffect } from 'react';
import { Loader2, Key } from 'lucide-react';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import { AuthState, User } from './types';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    token: null,
  });

  const [authViewMode, setAuthViewMode] = useState<'landing' | 'auth_login' | 'auth_signup'>('landing');

  // Verify and load session on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('jobcopilot_token');
    if (!storedToken) {
      setAuthState({ user: null, loading: false, token: null });
      return;
    }

    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${storedToken}`,
          }
        });

        if (response.ok) {
          const user = await response.json();
          setAuthState({
            user,
            loading: false,
            token: storedToken,
          });
        } else {
          // Token is stale or invalid, clear localStorage
          localStorage.removeItem('jobcopilot_token');
          setAuthState({ user: null, loading: false, token: null });
        }
      } catch (err) {
        console.error("Session verification failed:", err);
        setAuthState({ user: null, loading: false, token: null });
      }
    };

    checkSession();
  }, []);

  const handleAuthSuccess = (token: string, user: User) => {
    localStorage.setItem('jobcopilot_token', token);
    setAuthState({
      user,
      loading: false,
      token,
    });
    setAuthViewMode('landing'); // Reset sub-views
  };

  const handleLogout = () => {
    localStorage.removeItem('jobcopilot_token');
    setAuthState({
      user: null,
      loading: false,
      token: null,
    });
    setAuthViewMode('landing');
  };

  const handlePlanUpdated = (updatedUser: User) => {
    setAuthState(prev => ({
      ...prev,
      user: updatedUser,
    }));
  };

  // Loading spinner screen
  if (authState.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans px-4">
        <Loader2 className="h-10 w-10 text-slate-900 animate-spin mb-4" />
        <h2 className="font-display font-semibold text-sm text-slate-800 animate-pulse">
          Initialisation de JobCopilot...
        </h2>
      </div>
    );
  }

  // Active dashboard view if user is authenticated
  if (authState.token && authState.user) {
    return (
      <Dashboard
        user={authState.user}
        token={authState.token}
        onLogout={handleLogout}
        onPlanUpdated={handlePlanUpdated}
      />
    );
  }

  // Not authenticated screens
  if (authViewMode === 'auth_login' || authViewMode === 'auth_signup') {
    return (
      <AuthPage
        initialMode={authViewMode === 'auth_login' ? 'login' : 'signup'}
        onBack={() => setAuthViewMode('landing')}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // Landing Page by default
  return (
    <LandingPage
      onGetStarted={() => setAuthViewMode('auth_signup')}
      onLoginClick={() => setAuthViewMode('auth_login')}
    />
  );
}
