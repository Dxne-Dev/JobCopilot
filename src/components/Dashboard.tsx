import React, { useState, useEffect } from 'react';
import { LogOut, History, PlusCircle, CheckCircle, Zap, Shield, Sparkles, User, Briefcase, FileText, ChevronRight, LayoutGrid, Clock } from 'lucide-react';
import InputForm from './InputForm';
import ResultsDisplay from './ResultsDisplay';
import PricingSection from './PricingSection';
import { Generation, User as UserType } from '../types';

interface DashboardProps {
  user: UserType;
  token: string;
  onLogout: () => void;
  onPlanUpdated: (newUser: UserType) => void;
}

export default function Dashboard({ user, token, onLogout, onPlanUpdated }: DashboardProps) {
  const [history, setHistory] = useState<Generation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [generationLoading, setGenerationLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Selection states
  const [selectedGeneration, setSelectedGeneration] = useState<Generation | null>(null);
  const [viewState, setViewState] = useState<'create' | 'pricing' | 'history_item'>('create');

  // Fetch past evaluations on boot
  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await fetch('/api/history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Error reading history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    
    // Check if query parameters indicate dynamic stripe success
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout_status') === 'success') {
      setViewState('pricing');
      // Update our simulation immediately to handle this fallback gracefully if Stripe checkout went fine!
      fetch('/api/subscription/simulate-upgrade', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(r => r.json()).then(data => {
        if (data.user) onPlanUpdated(data.user);
      });
    }
  }, [token]);

  // Execute optimization request
  const handleOptimizeCandidature = async (cvText: string, jobText: string) => {
    setGenerationLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ cv: cvText, jobOffer: jobText })
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === 'CREDITS_EXHAUSTED') {
          setErrorMessage("Vos crédits d'essai sont épuisés. Veuillez passer à l'abonnement PRO pour générer de nouvelles analyses !");
          setViewState('pricing');
          return;
        }
        throw new Error(data.error || "Une erreur inconnue s'est produite avec l'IA.");
      }

      // Add fresh generation to state and display it
      setSelectedGeneration(data);
      setViewState('history_item');
      fetchHistory(); // Reload history items in sidebar
      
      // Update local user credits if they got consumed
      if (user.plan === 'free') {
        onPlanUpdated({
          ...user,
          credits: Math.max(0, user.credits - 1)
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Erreur de transmission d'optimisation.");
    } finally {
      setGenerationLoading(false);
    }
  };

  return (
    <div className="bg-[#F9FAFB] min-h-screen font-sans flex flex-col justify-between text-[#111827]">
      {/* Header bar */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => { setSelectedGeneration(null); setViewState('create'); }}>
            <div className="p-2 bg-black rounded-lg text-white">
              <Sparkles className="h-4.5 w-4.5 text-amber-400" />
            </div>
            <span className="font-display font-semibold text-lg text-gray-900 tracking-tight">JobCopilot Dashboard</span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-gray-800">{user.name || user.email}</span>
              <span className="text-[10px] text-gray-400 capitalize">Forfait {user.plan}</span>
            </div>
            
            <button 
              id="header-logout-btn"
              onClick={onLogout}
              className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg transition-colors hover:text-red-650 border border-gray-200 cursor-pointer"
              title="Se déconnecter"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main dashboard content area as a grid */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* LEFT COLUMN: Sidebar with Navigation & History integrated into a single layout menu card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 shadow-xs divide-y divide-gray-150 overflow-hidden">
              
              {/* Part 1: Navigation Actions */}
              <div className="p-4 bg-gray-50/40">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">Tableau de bord</h3>
                <div className="space-y-1.5 font-sans">
                  <button
                    id="nav-create-btn"
                    onClick={() => { setSelectedGeneration(null); setViewState('create'); }}
                    className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewState === 'create' && !selectedGeneration
                        ? 'bg-black text-white shadow-xs'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent'
                    }`}
                  >
                    <PlusCircle className="h-4.5 w-4.5" />
                    <span>Nouveau CV / Offre</span>
                  </button>

                  <button
                    id="nav-pricing-btn"
                    onClick={() => { setViewState('pricing'); }}
                    className={`w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewState === 'pricing'
                        ? 'bg-black text-white shadow-xs'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent'
                    }`}
                  >
                    <Zap className="h-4.5 w-4.5 text-amber-500" />
                    <span>Mon Forfait & Stripe</span>
                  </button>
                </div>
              </div>

              {/* Part 2: Past Evaluations History List */}
              <div className="p-4 bg-white">
                <div className="flex items-center justify-between mb-3 pb-1 border-b border-gray-50">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Historique ({history.length})</span>
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                </div>

                {loadingHistory ? (
                  <div className="py-8 text-center text-xs text-gray-400 animate-pulse">
                    Chargement de l'historique...
                  </div>
                ) : history.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center italic">
                    Aucun historique d'optimisation
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                    {history.map((item) => {
                      const isSelected = selectedGeneration?.id === item.id;
                      const dateStr = new Date(item.createdAt).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short'
                      });
                      
                      return (
                        <button
                          key={item.id}
                          id={`history-item-${item.id}`}
                          onClick={() => {
                            setSelectedGeneration(item);
                            setViewState('history_item');
                          }}
                          className={`w-full text-left p-3 rounded-lg border text-xs transition-all relative flex flex-col justify-between hover:border-gray-400 cursor-pointer ${
                            isSelected
                              ? 'border-gray-900 bg-gray-50 text-black font-semibold ring-1 ring-black'
                              : 'border-gray-200 bg-white text-gray-600'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-gray-800 truncate max-w-[120px]">
                              {item.optimizedCv.split('\n')[0]?.replace(/[#*_-]/g, '').trim() || "Candidature"}
                            </span>
                            <span className="text-[10px] text-gray-405">{dateStr}</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-gray-505 mt-1">
                            <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">
                              Score ATS {item.analysis?.atsScore}%
                            </span>
                            <ChevronRight className="h-3 w-3 text-gray-400" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: Interactive Workspaces */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Error alerts */}
            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800 rounded-xl flex items-start space-x-2">
                <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <div className="leading-tight">
                  <span className="font-semibold">Oups !</span> {errorMessage}
                </div>
              </div>
            )}

            {/* VIEW 1: Input Form for new cv optimization */}
            {viewState === 'create' && (
              <InputForm
                onOptimize={handleOptimizeCandidature}
                loading={generationLoading}
                credits={user.credits}
                plan={user.plan}
              />
            )}

            {/* VIEW 2: Subscriptions & pricing */}
            {viewState === 'pricing' && (
              <PricingSection
                user={user}
                token={token}
                onPlanUpdated={onPlanUpdated}
              />
            )}

            {/* VIEW 3: Results display of individual generated elements */}
            {viewState === 'history_item' && selectedGeneration && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-5 py-3 shadow-xs">
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4.5 w-4.5 text-gray-500" />
                    <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider">
                      Consultation des résultats enregistrés
                    </span>
                  </div>
                  
                  <button
                    id="new-optimization-top-btn"
                    onClick={() => { setSelectedGeneration(null); setViewState('create'); }}
                    className="text-xs font-semibold px-4 py-2 bg-black text-white hover:bg-gray-905 rounded-full transition-colors cursor-pointer"
                  >
                    Nouvelle optimisation
                  </button>
                </div>

                <ResultsDisplay
                  optimizedCv={selectedGeneration.optimizedCv}
                  coverLetter={selectedGeneration.coverLetter}
                  atsKeywords={selectedGeneration.atsKeywords}
                  analysis={selectedGeneration.analysis}
                />
              </div>
            )}

          </div>

        </div>
      </main>

      {/* Foot bar */}
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-gray-400 text-xs mt-12">
        <p>© 2026 JobCopilot. Tous droits réservés.</p>
      </footer>
    </div>
  );
}
