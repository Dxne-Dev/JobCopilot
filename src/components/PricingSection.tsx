import React, { useState } from 'react';
import { CheckCircle2, Loader2, Sparkles, AlertCircle, RefreshCw, Zap, Key } from 'lucide-react';

interface PricingSectionProps {
  user: any;
  onPlanUpdated: (newUserState: any) => void;
  token: string;
}

export default function PricingSection({ user, onPlanUpdated, token }: PricingSectionProps) {
  const [loading, setLoading] = useState(false);
  const [stripeLoading, setStripeLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simulated upgrade for developer/local evaluation (absolutely perfect UX)
  const handleSimulateUpgrade = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/subscription/simulate-upgrade', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      onPlanUpdated(data.user);
    } catch (err: any) {
      setError(err.message || "Erreur de simulation d'upgrade.");
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateCancel = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/subscription/simulate-cancel', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      onPlanUpdated(data.user);
    } catch (err: any) {
      setError(err.message || "Erreur d'annulation de simulation.");
    } finally {
      setLoading(false);
    }
  };

  // Real Stripe Checkout redirect
  const handleRealStripeCheckout = async () => {
    setError(null);
    setStripeLoading(true);
    try {
      const res = await fetch('/api/subscription/checkout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.simulated) {
        // Stripe keys are actually missing on server, fallback gracefully and prompt simulated upgrade
        setError("Configuration Stripe manquante sur le serveur (STRIPE_SECRET_KEY). Rôle de simulation activé : utilisez le bouton ci-dessous pour simuler l'achat immédiatement.");
        return;
      }

      if (data.url) {
        window.location.href = data.url; // Target to raw stripe checkout
      }
    } catch (err: any) {
      setError(err.message || "Erreur de liaison Stripe.");
    } finally {
      setStripeLoading(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm text-[#111827]">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-gray-50 border border-gray-150 rounded-lg text-gray-800">
          <Zap className="h-5 w-5 text-amber-500" />
        </div>
        <div>
          <h2 className="font-display font-bold text-xl text-gray-900">Gérer mon forfait SaaS</h2>
          <p className="text-xs text-gray-500">Activez le mode illimité pour optimiser vos chances d'embauche.</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-amber-50/50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start space-x-2">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-600" />
          <div className="leading-relaxed">
            <p className="font-semibold">{error}</p>
          </div>
        </div>
      )}

      {/* Subscription Status Panel */}
      <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Statut actuel</span>
          <div className="flex items-center space-x-2 mt-1 font-sans">
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${user.plan === 'pro' ? 'bg-black text-white' : 'bg-gray-200 text-gray-700'}`}>
              Forfait {user.plan === 'pro' ? 'PRO' : 'Gratuit (Essai)'}
            </span>
            <span className="text-xs text-gray-500 font-medium">
              {user.plan === 'pro' ? 'Optimisations illimitées actives' : `${user.credits} crédit(s) restant(s)`}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {user.plan === 'pro' ? (
            <button
              id="cancel-simulation-btn"
              onClick={handleSimulateCancel}
              disabled={loading}
              className="px-4 py-2 bg-white border border-gray-250 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Revenir au forfait gratuit (Simulation)</span>
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                id="stripe-checkout-btn"
                onClick={handleRealStripeCheckout}
                disabled={stripeLoading || loading}
                className="px-4 py-2 bg-black hover:bg-gray-900 text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 shadow-sm cursor-pointer"
              >
                {stripeLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Passer PRO avec Stripe</span>
              </button>
              
              <button
                id="simulate-upgrade-btn"
                onClick={handleSimulateUpgrade}
                disabled={loading || stripeLoading}
                className="px-4 py-2 bg-gray-100 text-gray-800 border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors flex items-center space-x-1 cursor-pointer"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Activer PRO (Démo Instantanée)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-semibold text-gray-950 text-sm mb-3">Fonctionnalités JobCopilot Pro</h3>
          <ul className="space-y-2 text-xs text-gray-600">
            <li className="flex items-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2" />
              <span>Optimisation CV & Pitch de compétences en illimité</span>
            </li>
            <li className="flex items-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2" />
              <span>Lettres de motivations adaptées à 100% en illimité</span>
            </li>
            <li className="flex items-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2" />
              <span>Mots-clés stratégiques recommandés par notre IA</span>
            </li>
            <li className="flex items-center">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2" />
              <span>Diagnostic de l'offre et score de compatibilité ATS</span>
            </li>
          </ul>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-dashed border-gray-300 text-xs">
          <div className="flex items-center space-x-2 text-gray-800 font-semibold mb-2">
            <Key className="h-4 w-4 text-gray-600" />
            <span>Note aux Développeurs (SaaS MVP) :</span>
          </div>
          <p className="text-gray-600 leading-relaxed font-sans">
            Pour activer les paiements par carte bancaire Stripe réels, ajoutez simplement votre <code className="bg-gray-200 px-1 py-0.5 rounded text-gray-800 font-mono text-[10px]">STRIPE_SECRET_KEY</code> et <code className="bg-gray-200 px-1 py-0.5 rounded text-gray-800 font-mono text-[10px]">STRIPE_WEBHOOK_SECRET</code> dans vos secrets d'environnement.
          </p>
          <div className="mt-2.5 text-[10px] text-gray-400">
            *La simulation d'achat est disponible librement pour tester l'intégralité du tunnel de génération Pro immédiatement.
          </div>
        </div>
      </div>
    </div>
  );
}
