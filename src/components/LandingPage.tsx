import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, Zap, Briefcase, FileText, CheckCircle2 } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onLoginClick: () => void;
}

export default function LandingPage({ onGetStarted, onLoginClick }: LandingPageProps) {
  return (
    <div className="bg-[#F9FAFB] min-h-screen font-sans flex flex-col justify-between text-[#111827]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-black rounded-lg text-white font-bold h-8 w-8 flex items-center justify-center">
              <span>J</span>
            </div>
            <span className="font-display font-semibold text-lg text-gray-900 tracking-tight">JobCopilot</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              id="header-login-btn"
              onClick={onLoginClick}
              className="text-sm font-semibold text-gray-600 hover:text-gray-950 transition-colors cursor-pointer"
            >
              Connexion
            </button>
            <button 
              id="header-register-btn"
              onClick={onGetStarted}
              className="text-xs font-semibold px-4 py-2 bg-black text-white rounded-md hover:bg-gray-800 transition-all duration-200 shadow-sm cursor-pointer"
            >
              S'inscrire gratuitement
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow">
        <section className="py-16 md:py-24 max-w-5xl mx-auto px-4 text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-gray-200 rounded-full text-gray-700 text-xs font-semibold mb-6 animate-pulse-subtle">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Version MVP 100% Fonctionnelle — Propulsée par Gemini 3.5</span>
          </div>
          
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-gray-950 tracking-tight leading-none mb-6">
            Passez les filtres ATS.<br className="hidden sm:inline" />
            Décrochez plus <span className="text-black underline decoration-gray-300 decoration-4 underline-offset-4">d'entretiens</span>.
          </h1>
          
          <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
            Optimisez votre CV pour n'importe quelle offre d'emploi en 10 secondes. Générez une lettre de motivation percutante et devez ultra-compatible avec n'importe quelle offre.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button 
              id="hero-cta-btn"
              onClick={onGetStarted}
              className="w-full sm:w-auto px-8 py-4 bg-black hover:bg-gray-950 text-white rounded-full font-bold text-base transition-all duration-300 transform hover:-translate-y-0.5 flex items-center justify-center space-x-2 shadow-xl hover:shadow-2xl cursor-pointer"
            >
              <span>Optimiser mon CV maintenant</span>
              <ArrowRight className="h-5 w-5" />
            </button>
            <a 
              href="#pricing-section"
              className="w-full sm:w-auto px-6 py-4 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-full font-semibold text-sm transition-colors flex items-center justify-center"
            >
              Voir les tarifs
            </a>
          </div>

          {/* Visual Showcase (Feature Bento) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left mb-24">
            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:border-gray-300 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-150 flex items-center justify-center text-gray-900 mb-6">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-950 mb-2">CV Optimisé ATS</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Notre IA adapte vos expériences et compétences précisément aux terminologies recherchées par l'algorithme de recrutement.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:border-gray-300 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-150 flex items-center justify-center text-gray-900 mb-6">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-950 mb-2">Lettre de Motivation</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Fini le syndrome de la page blanche. Générez instantanément un texte de 300 à 400 mots ultra-convaincant, aligné avec votre profil.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:border-gray-300 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-150 flex items-center justify-center text-gray-900 mb-6">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-gray-950 mb-2">Score de compatibilité ATS</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Obtenez une analyse rigoureuse de vos points forts, défaillances critiques et conseils de correction rapides en un coup d'œil.
              </p>
            </div>
          </div>

          {/* Pricing anchor */}
          <div id="pricing-section" className="py-12 border-t border-gray-200">
            <div className="max-w-3xl mx-auto">
              <h2 className="font-display text-3xl font-bold text-gray-950 mb-2">Des tarifs simples, transparents</h2>
              <p className="text-gray-600 mb-10">Essayez notre solution gratuitement, passez à la vitesse supérieure quand vous le décidez.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-left max-w-2xl mx-auto">
                {/* Free Tier */}
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900 mb-1">Essai Gratuit</h3>
                    <p className="text-xs text-gray-500 mb-4">Pour tester la puissance de JobCopilot</p>
                    <div className="text-3xl font-display font-bold text-gray-950 mb-6">0€ <span className="text-xs text-gray-505 font-sans font-normal">sans engagement</span></div>
                    
                    <ul className="space-y-3 col-span-2 mb-6">
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>1 Optimisation complète de l'offre (CV de test)</span>
                      </li>
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>1 Lettre de motivation correspondante</span>
                      </li>
                      <li className="flex items-start text-xs text-gray-400">
                        <div className="h-4 w-4 rounded-full border border-gray-300 mr-2 flex-shrink-0" />
                        <span>Mots-clés ATS et score de compatibilité</span>
                      </li>
                    </ul>
                  </div>
                  <button 
                    id="pricing-free-cta"
                    onClick={onGetStarted}
                    className="w-full py-2.5 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 font-semibold rounded-lg text-xs transition-colors cursor-pointer border border-gray-200"
                  >
                    Démarrer le test
                  </button>
                </div>

                {/* Pro Tier */}
                <div className="bg-white p-6 rounded-2xl border border-gray-350 shadow-sm relative flex flex-col justify-between">
                  <div className="absolute top-0 right-6 transform -translate-y-1/2 bg-black text-white text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full">
                    Populaire
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900 mb-1">Plan Pro</h3>
                    <p className="text-xs text-gray-500 mb-4">Pour les candidats sérieux en recherche</p>
                    <div className="text-3xl font-display font-bold text-gray-950 mb-6">19€ <span className="text-xs text-gray-505 font-sans font-normal">/ mois</span></div>
                    
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>Optimisations de CV <strong>illimitées</strong></span>
                      </li>
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>Générations de lettres <strong>illimitées</strong></span>
                      </li>
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>Analyse de mots-clés ATS détaillée</span>
                      </li>
                      <li className="flex items-start text-xs text-gray-600">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 flex-shrink-0" />
                        <span>Accès prioritaire aux modèles IA rapides</span>
                      </li>
                    </ul>
                  </div>
                  <button 
                    id="pricing-pro-cta"
                    onClick={onGetStarted}
                    className="w-full py-2.5 px-4 bg-black hover:bg-gray-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    S'abonner maintenant
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between text-gray-500 text-sm">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <span className="font-display font-bold text-gray-800">JobCopilot SaaS</span>
            <span className="text-xs text-gray-400">© 2026. Tous droits réservés.</span>
          </div>
          <div className="flex space-x-6">
            <a href="#pricing-section" className="hover:text-gray-900 transition-colors">Tarifs</a>
            <span className="text-gray-300">|</span>
            <span className="text-xs text-gray-400">Conçu pour l'efficacité absolue et le passage des ATS.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
