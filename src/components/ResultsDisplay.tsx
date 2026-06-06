import React, { useState } from 'react';
import { CheckCircle, Copy, AlertTriangle, FileText, Sparkles, Star, Lightbulb, ChevronRight, Check } from 'lucide-react';

interface ResultsDisplayProps {
  optimizedCv: string;
  coverLetter: string;
  atsKeywords: string[];
  analysis: {
    strengths: string[];
    weaknesses: string[];
    atsScore: number;
    quickFixes: string[];
  };
}

export default function ResultsDisplay({ optimizedCv, coverLetter, atsKeywords, analysis }: ResultsDisplayProps) {
  const [activeTab, setActiveTab] = useState<'cv' | 'letter' | 'ats'>('cv');
  const [copiedCv, setCopiedCv] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);

  const copyToClipboard = (text: string, type: 'cv' | 'letter') => {
    navigator.clipboard.writeText(text);
    if (type === 'cv') {
      setCopiedCv(true);
      setTimeout(() => setCopiedCv(false), 2000);
    } else {
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 2000);
    }
  };

  // Determine ATS compatibility rating and color styles
  const getScoreColor = (score: number) => {
    if (score >= 80) return { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', fill: 'bg-emerald-500', text: 'Excellent' };
    if (score >= 60) return { bg: 'bg-amber-50 text-amber-800 border-amber-200', fill: 'bg-amber-500', text: 'Correct, optimisations recommandées' };
    return { bg: 'bg-red-50 text-red-800 border-red-200', fill: 'bg-red-500', text: 'Risque élevé d\'exclusion automatique' };
  };

  const scoreMeta = getScoreColor(analysis.atsScore);

  return (
    <div className="space-y-6 text-[#111827]">
      {/* ATS score overview banner */}
      <div className={`p-6 border rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${scoreMeta.bg}`}>
        <div className="flex items-center space-x-4">
          <div className="relative flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="6" className="text-gray-200/50" fill="transparent" />
              <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="6" strokeDasharray={175} strokeDashoffset={175 - (175 * analysis.atsScore) / 100} className="text-black" fill="transparent" linecap="round" />
            </svg>
            <span className="absolute text-base font-bold text-gray-900">{analysis.atsScore}%</span>
          </div>
          
          <div>
            <h3 className="font-display font-bold text-lg text-gray-950">Compatibilité ATS estimée</h3>
            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
              Diagnostic global : <strong className="font-semibold text-gray-900">{scoreMeta.text}</strong>. Nous avons automatiquement intégré les mots-clés manquants stratégiques.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs navigation for results */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6" aria-label="Tabs">
          <button
            id="tab-cv-btn"
            onClick={() => setActiveTab('cv')}
            className={`border-b-2 py-3 px-1 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'cv'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            CV IA Optimisé
          </button>
          
          <button
            id="tab-letter-btn"
            onClick={() => setActiveTab('letter')}
            className={`border-b-2 py-3 px-1 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'letter'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            Lettre de Motivation
          </button>

          <button
            id="tab-ats-btn"
            onClick={() => setActiveTab('ats')}
            className={`border-b-2 py-3 px-1 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'ats'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            Analyse ATS & Mots-Clés
          </button>
        </nav>
      </div>

      {/* RENDER ACTIVE TAB */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        {/* CV TAB */}
        {activeTab === 'cv' && (
          <div>
            <div className="bg-gray-50 border-b border-gray-100 flex items-center justify-between px-6 py-3.5">
              <span className="text-xs font-bold text-gray-750 flex items-center space-x-1.5">
                <FileText className="h-4 w-4" />
                <span>Format CV recommandé pour intégration directe</span>
              </span>
              <button
                id="copy-cv-btn"
                onClick={() => copyToClipboard(optimizedCv, 'cv')}
                className="text-xs font-semibold text-white bg-black hover:bg-gray-900 px-3.5 py-1.5 rounded-lg flex items-center space-x-1 transition-colors cursor-pointer"
              >
                {copiedCv ? <Check className="h-3.5 w-3.5 text-emerald-450" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCv ? "Copié !" : "Copier le CV"}</span>
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs text-gray-500 mb-4 italic">
                *Copiez le bloc rédigé ci-dessous et insérez-le dans votre traitement de texte habituel.
              </p>
              <pre className="text-xs font-mono text-gray-800 overflow-x-auto whitespace-pre-wrap leading-relaxed bg-gray-50 p-6 rounded-xl border border-gray-100">
                {optimizedCv}
              </pre>
            </div>
          </div>
        )}

        {/* LETTER TAB */}
        {activeTab === 'letter' && (
          <div>
            <div className="bg-gray-50 border-b border-gray-100 flex items-center justify-between px-6 py-3.5">
              <span className="text-xs font-bold text-gray-750 flex items-center space-x-1.5">
                <Sparkles className="h-4 w-4 text-gray-600" />
                <span>Lettre personnalisée correspondante (300-400 mots)</span>
              </span>
              <button
                id="copy-letter-btn"
                onClick={() => copyToClipboard(coverLetter, 'letter')}
                className="text-xs font-semibold text-white bg-black hover:bg-gray-900 px-3.5 py-1.5 rounded-lg flex items-center space-x-1 transition-colors cursor-pointer"
              >
                {copiedLetter ? <Check className="h-3.5 w-3.5 text-emerald-450" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLetter ? "Copiée !" : "Copier la lettre"}</span>
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs text-gray-500 mb-4 italic">
                *Rédigée pour faire écho aux mots-clés requis tout en restant fluide et percutante.
              </p>
              <pre className="text-xs font-mono text-gray-800 overflow-x-auto whitespace-pre-wrap leading-relaxed bg-gray-50 p-6 rounded-xl border border-gray-100">
                {coverLetter}
              </pre>
            </div>
          </div>
        )}

        {/* ATS & KEYWORDS TAB */}
        {activeTab === 'ats' && (
          <div className="p-6 space-y-8">
            {/* ATS keywords parsed tags */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 block">
                Mots-clés ATS clés injectés dans vos documents
              </h4>
              <div className="flex flex-wrap gap-2">
                {atsKeywords && atsKeywords.length > 0 ? (
                  atsKeywords.map((word, i) => (
                    <span key={i} className="text-xs font-medium px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-800 rounded-lg hover:border-gray-300 transition-colors">
                      {word}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-500">Aucun mot-clé spécifique identifié.</span>
                )}
              </div>
            </div>

            {/* Strengths / Weaknesses SWOT */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-150">
              {/* Forces */}
              <div className="bg-emerald-50/40 border border-emerald-100 p-5 rounded-xl">
                <div className="flex items-center space-x-2 text-emerald-900 font-bold text-sm mb-3">
                  <Star className="h-4.5 w-4.5 text-emerald-600" />
                  <span>Points forts stratégiques</span>
                </div>
                <ul className="space-y-2">
                  {analysis.strengths && analysis.strengths.length > 0 ? (
                    analysis.strengths.map((str, i) => (
                      <li key={i} className="flex gap-2 items-start text-xs text-gray-700">
                        <Check className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span>{str}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-gray-400">Aucun point fort spécifique généré</li>
                  )}
                </ul>
              </div>

              {/* Faiblesses */}
              <div className="bg-red-50/40 border border-red-100 p-5 rounded-xl">
                <div className="flex items-center space-x-2 text-red-900 font-bold text-sm mb-3">
                  <AlertTriangle className="h-4.5 w-4.5 text-red-600" />
                  <span>Lacunes prioritaires identifiées</span>
                </div>
                <ul className="space-y-2">
                  {analysis.weaknesses && analysis.weaknesses.length > 0 ? (
                    analysis.weaknesses.map((weak, i) => (
                      <li key={i} className="flex gap-2 items-start text-xs text-gray-700">
                        <ChevronRight className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                        <span>{weak}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-xs text-gray-400">Aucune faiblesse majeure détectée</li>
                  )}
                </ul>
              </div>
            </div>

            {/* Quick Actions Suggestions */}
            {analysis.quickFixes && analysis.quickFixes.length > 0 && (
              <div className="bg-amber-50/30 border border-amber-100 p-5 rounded-xl pt-4">
                <div className="flex items-center space-x-2 text-amber-900 font-bold text-sm mb-3">
                  <Lightbulb className="h-4.5 w-4.5 text-amber-600" />
                  <span>Conseils d'action immédiats</span>
                </div>
                <ul className="space-y-2.5">
                  {analysis.quickFixes.map((fix, i) => (
                    <li key={i} className="flex gap-2 items-start text-xs text-gray-700 leading-relaxed">
                      <span className="text-amber-800 font-bold text-[10px] uppercase bg-amber-100 px-2 py-0.5 rounded flex-shrink-0 mt-0.5">Étape {i+1}</span>
                      <span>{fix}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
