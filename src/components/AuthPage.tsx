import React, { useState } from 'react';
import { Mail, Lock, User, Sparkles, AlertCircle, ArrowLeft, Loader2, Compass } from 'lucide-react';

interface AuthPageProps {
  onBack: () => void;
  onAuthSuccess: (token: string, user: any) => void;
  initialMode?: 'login' | 'signup';
}

export default function AuthPage({ onBack, onAuthSuccess, initialMode = 'login' }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const url = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    const body = mode === 'login' 
      ? { email, password } 
      : { email, password, name };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Une erreur d'authentification s'est produite.");
      }

      // Trigger successful login
      onAuthSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || "Impossible de se connecter au serveur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#F9FAFB] min-h-screen font-sans flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative text-[#111827]">
      {/* Top back button */}
      <button 
        id="auth-back-btn"
        onClick={onBack}
        className="absolute top-6 left-6 inline-flex items-center space-x-2 text-sm text-gray-500 hover:text-black transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour au site</span>
      </button>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-black rounded-xl text-white shadow-md">
            <Compass className="h-6 w-6" />
          </div>
        </div>
        
        <h2 className="text-center font-display text-3xl font-bold tracking-tight text-gray-900 mb-2">
          {mode === 'login' ? "Connectez-vous à votre espace" : "Créer votre compte gratuit"}
        </h2>
        <p className="text-center text-sm text-gray-500 max-w-sm mx-auto">
          {mode === 'login' ? "Entrez vos identifiants pour poursuivre l'optimisation" : "Obtenez 1 crédit d'analyse IA immédiatement après votre inscription"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 border border-gray-200 sm:rounded-2xl sm:px-10 shadow-sm">
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-100 rounded-lg flex items-start text-xs text-red-700 space-x-2.5">
              <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-500 mt-0.5" />
              <span className="leading-tight">{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="auth-name">
                  Nom complet
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-450">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jean Dupont"
                    className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="auth-email">
                Adresse email
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-450">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jean.dupont@example.com"
                  className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1" htmlFor="auth-password">
                Mot de passe
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-450">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-405 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <button
                id="auth-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-black hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <span>{mode === 'login' ? "Se connecter" : "S'inscrire gratuitement"}</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-gray-100 pt-6 text-center text-xs">
            {mode === 'login' ? (
              <p className="text-gray-500">
                Vous n'avez pas encore de compte ?{" "}
                <button 
                  id="auth-switch-to-signup"
                  onClick={() => { setError(null); setMode('signup'); }}
                  className="font-bold text-black hover:underline cursor-pointer"
                >
                  Créer un compte
                </button>
              </p>
            ) : (
              <p className="text-gray-500">
                Déjà inscrit ?{" "}
                <button 
                  id="auth-switch-to-login"
                  onClick={() => { setError(null); setMode('login'); }}
                  className="font-bold text-black hover:underline cursor-pointer"
                >
                  Se connecter
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
