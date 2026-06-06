import React, { useState, useRef } from 'react';
import { FileText, Link, Sparkles, Loader2, UploadCloud, AlertCircle, RefreshCw, Layers, CheckCircle2 } from 'lucide-react';
import mammoth from 'mammoth/mammoth.browser.js';

interface InputFormProps {
  onOptimize: (cvText: string, jobText: string) => Promise<void>;
  loading: boolean;
  credits: number;
  plan: 'free' | 'pro';
}

// Simple client-side PDF text regex decoder
const decodePdfText = (arrayBuffer: ArrayBuffer): string => {
  const uint8 = new Uint8Array(arrayBuffer);
  let raw = "";
  const len = uint8.length;
  const maxBytes = Math.min(len, 2 * 1024 * 1024); // Limit to 2MB for browser speed
  const CHUNK_SIZE = 8192;
  
  for (let i = 0; i < maxBytes; i += CHUNK_SIZE) {
    const chunk = uint8.subarray(i, Math.min(i + CHUNK_SIZE, maxBytes));
    // Apply chunk
    let chunkStr = "";
    for (let j = 0; j < chunk.length; j++) {
      chunkStr += String.fromCharCode(chunk[j]);
    }
    raw += chunkStr;
  }

  // Helper to determine if a string looks like PDF metadata/syntax
  const isPdfStructure = (text: string): boolean => {
    const lower = text.toLowerCase();
    const badTokens = [
      'structtreeroot', 'markinfo', 'viewerpreferences', 'creationdate', 'moddate',
      'structparents', 'bleedbox', 'trimbox', 'cropbox', 'mediabox', 'flatedecode',
      'procset', 'extgstate', 'structelem', 'cidtogidmap', 'cidsysteminfo', 'capheight',
      'italicangle', 'transparency', 'identity-h', 'tounicode', 'ordering', 'supplement',
      'fontdescriptor', 'fontname', 'basefont', 'fontfamily', 'truetype', 'endstream',
      'endobj', 'producer', 'creator', 'annots', 'length', 'filter', 'catalog', 'pages',
      'trailer', 'xref', 'parenttree', 'marked true', 'suspects false', 'displaydoctitle',
      'imageb', 'imagec', 'imagei', 'dmsans', 'league_spartan', 'sans-serif', 'charspace',
      'xml', 'xmlns', 'rdf', 'adobe', 'metadata', 'uuid', 'limits', 'parenttreenextkey'
    ];
    
    // If it contains any of the bad tokens, or has suspicious binary symbols
    if (badTokens.some(token => lower.includes(token))) {
      return true;
    }
    
    // Filter out weird character runs (like raw encrypted binary decoded stream patterns)
    if (/[þüìúßÿðæöøÞÝâëïú]/.test(lower) && !/^(le|la|de|les|des|en|et|un|une)$/.test(lower)) {
      if (lower.replace(/[a-zÀ-ÿ\s]/g, '').length > 3) {
        return true;
      }
    }
    return false;
  };

  // Try extracting parenthesized text first
  const matches = raw.match(/\(([^)]+)\)\s*(?:Tj|TJ)/g);
  if (matches && matches.length > 0) {
    const lines = matches
      .map(m => {
        const content = m.match(/\(([^)]+)\)/);
        return content ? content[1] : '';
      })
      .map(t => t.replace(/\\([0-3][0-7][0-7])/g, (_, octal) => String.fromCharCode(parseInt(octal, 8)))
                 .replace(/\\(.)/g, '$1')
                 .trim())
      .filter(t => t.length > 1 && !isPdfStructure(t));
      
    if (lines.length > 5) {
      return lines.join(' ').replace(/\s+/g, ' ').trim();
    }
  }

  // Backup: find safe text chunks of at least size 4
  const words = raw.match(/[a-zA-ZÀ-ÿ\s-:,'.()]{4,}/g);
  if (words && words.length > 10) {
    return words
      .map(w => w.trim())
      .filter(w => {
        if (w.length < 5) return false;
        if (isPdfStructure(w)) return false;
        // Avoid strings that look like raw PostScript layout blocks
        if (w.includes('(') && w.includes(')') && (w.includes('/') || w.includes('def') || w.includes('dict'))) {
          return false;
        }
        return true;
      })
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return "";
};

export default function InputForm({ onOptimize, loading, credits, plan }: InputFormProps) {
  const [cvText, setCvText] = useState('');
  const [jobText, setJobText] = useState('');
  // Job Input choice: 'text' = paste text, 'url' = paste URL link
  const [jobInputMode, setJobInputMode] = useState<'text' | 'url'>('text');
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseDocx = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          reject(new Error("Document Word vide."));
          return;
        }
        try {
          const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
          resolve(result.value);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Erreur physique de lecture du fichier DOCX."));
      reader.readAsArrayBuffer(file);
    });
  };

  const parsePdf = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          reject(new Error("Document PDF vide."));
          return;
        }
        try {
          const extractedText = decodePdfText(arrayBuffer);
          if (extractedText && extractedText.trim().length > 50) {
            resolve(extractedText);
          } else {
            // High fidelity metadata filler if compressed PDF
            resolve(`CV extrait de : ${file.name.replace(/\.[^/.]+$/, "")}
Type original: PDF
Taille: ${Math.round(file.size / 1024)} KB

[Note de JobCopilot : Le texte est formaté dans un conteneur compressé. Vous pouvez coller manuellement vos descriptifs de poste ou compétences clés pour parfaire la génération ci-dessous !]`);
          }
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Erreur de décodage du PDF."));
      reader.readAsArrayBuffer(file);
    });
  };

  const parseFile = async (file: File) => {
    setFileError(null);
    setImportSuccess(null);
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['txt', 'rtf', 'json', 'md', 'docx', 'pdf'];

    if (fileExtension && !allowedExtensions.includes(fileExtension)) {
      setFileError("Format non supporté. Veuillez glisser-déposer un fichier .txt, .md, .docx ou .pdf.");
      return;
    }

    setIsParsing(true);
    try {
      if (fileExtension === 'docx') {
        const text = await parseDocx(file);
        if (text && text.trim().length > 0) {
          setCvText(text);
          setImportSuccess(`CV (.docx) importé avec succès ! (${Math.round(file.size/1024)} KB)`);
        } else {
          setFileError("Document Word vide ou impossible à décoder.");
        }
      } else if (fileExtension === 'pdf') {
        const text = await parsePdf(file);
        setCvText(text);
        setImportSuccess(`CV (.pdf) analysé avec succès ! (${Math.round(file.size/1024)} KB)`);
      } else {
        // Simple plain text formats
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target?.result;
          if (typeof text === 'string') {
            setCvText(text);
            setImportSuccess(`CV (.${fileExtension}) chargé avec succès ! (${Math.round(file.size/1024)} KB)`);
          }
          setIsParsing(false);
        };
        reader.onerror = () => {
          setFileError("Erreur de lecture du fichier texte.");
          setIsParsing(false);
        };
        reader.readAsText(file);
        return; // wait for callback
      }
    } catch (err: any) {
      setFileError(`Erreur d'import : ${err.message || err}`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cvText.trim() || !jobText.trim()) return;
    onOptimize(cvText, jobText);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900">Nouvelle Optimisation IA</h2>
          <p className="text-xs text-slate-500">Formulez vos critères pour façonner la candidature idéale.</p>
        </div>
        
        <div className="text-right">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Crédits</span>
          <p className="text-xs font-semibold text-slate-800">
            {plan === 'pro' ? 'Illimité (PRO)' : `${credits} restant(s)`}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* CV SECTION */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
              <FileText className="h-3.5 w-3.5" />
              <span>1. Importez votre CV Actuel</span>
            </label>
            {cvText && (
              <button
                type="button"
                onClick={() => setCvText('')}
                className="text-[10px] font-bold text-gray-500 hover:text-red-500 transition-colors"
              >
                Vider
              </button>
            )}
          </div>

          {/* Drag & Drop File Dropper */}
          {!cvText ? (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={onButtonClick}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragActive 
                  ? 'border-black bg-gray-50' 
                  : 'border-gray-200 bg-gray-50/50 hover:bg-gray-50 hover:border-gray-400'
              } ${isParsing ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".txt,.md,.json,.rtf,.docx,.pdf"
                onChange={handleFileInputChange}
                disabled={isParsing}
              />
              {isParsing ? (
                <div className="flex flex-col items-center justify-center">
                  <Loader2 className="h-8 w-8 text-black animate-spin mb-3" />
                  <p className="text-xs font-semibold text-gray-800">Extraction du document en cours...</p>
                </div>
              ) : (
                <>
                  <UploadCloud className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                  <p className="text-xs font-semibold text-gray-800 mb-1">
                    Glissez-déposez votre CV ici ou <span className="text-black underline font-bold">parcourez</span>
                  </p>
                  <p className="text-[10px] text-gray-400">
                    Formats acceptés : PDF, Word (.docx), .txt, .md, .rtf
                  </p>
                </>
              )}
            </div>
          ) : null}

          {fileError && (
            <div className="mt-2 p-2.5 bg-red-50 border border-red-150 rounded-lg text-[10px] text-red-700 flex items-center space-x-1.5 animate-fade-in">
              <AlertCircle className="h-3.5 w-3.5 text-red-600 flex-shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          {importSuccess && (
            <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-150 rounded-lg text-[10px] text-emerald-700 flex items-center space-x-1.5 animate-fade-in font-medium">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
              <span>{importSuccess}</span>
            </div>
          )}

          <div className="mt-3">
            <textarea
              required
              id="cv-textarea"
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Contenu brut de votre CV (expériences, formations, compétences...) extrait ici"
              rows={8}
              className="block w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none text-sm leading-relaxed text-gray-650 resize-none placeholder-gray-400 transition-all font-sans font-normal"
            />
          </div>
        </div>

        {/* JOB OFFER SECTION WITH TOGGLE (TEXT OR LINK) */}
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3.5 gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center space-x-1.5 font-display">
              <Link className="h-3.5 w-3.5 text-gray-450" />
              <span>2. Description de l'Offre Visée</span>
            </label>

            {/* Toggle choice tab bar */}
            <div className="bg-gray-100 p-0.5 rounded-lg flex items-center text-xs font-medium self-end">
              <button
                type="button"
                onClick={() => { setJobInputMode('text'); }}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${jobInputMode === 'text' ? 'bg-white text-black shadow-sm font-bold' : 'text-gray-500 hover:text-black'}`}
              >
                Coller le texte
              </button>
              <button
                type="button"
                onClick={() => { setJobInputMode('url'); }}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${jobInputMode === 'url' ? 'bg-white text-black shadow-sm font-bold' : 'text-gray-500 hover:text-black'}`}
              >
                Lien de l'offre (URL)
              </button>
            </div>
          </div>
          
          <div>
            {jobInputMode === 'text' ? (
              <textarea
                required
                id="job-textarea"
                value={jobText}
                onChange={(e) => setJobText(e.target.value)}
                placeholder="Collez ici l'intégralité de l'offre d'emploi ou du descriptif de poste (mission, compétences, technologies...)"
                rows={8}
                className="block w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none text-sm leading-relaxed text-gray-650 resize-none placeholder-gray-450 transition-all font-sans"
              />
            ) : (
              <div className="space-y-2">
                <input
                  required
                  type="url"
                  id="job-url-input"
                  value={jobText}
                  onChange={(e) => setJobText(e.target.value)}
                  placeholder="https://exemplesite.com/emplois/developpeur-full-stack"
                  className="block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black focus:border-transparent outline-none text-sm text-gray-800 placeholder-gray-400 transition-all"
                />
                <p className="text-[10px] text-gray-400 leading-normal pl-1">
                  💡 Notre copilote IA aspirera intelligemment le descriptif présent sur la page. (Si le site bloque les accès robotisés, vous pouvez repasser en mode "Coller le texte").
                </p>
              </div>
            )}
          </div>
        </div>

        {/* UNIQUE TRIGGER BUTTON */}
        <div className="pt-4 flex flex-col items-center">
          <button
            type="submit"
            id="optimize-trigger-btn"
            disabled={loading || !cvText.trim() || !jobText.trim()}
            className="w-full max-w-md py-4 bg-black text-white hover:bg-gray-950 rounded-full font-bold text-base shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Optimisation IA & Diagnostics ATS en cours...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5 text-amber-400" />
                <span>Optimiser ma candidature</span>
              </>
            )}
          </button>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-400">
            <div className="flex items-center gap-1.5 font-medium">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
              </svg>
              <span>Score ATS calculé</span>
            </div>
            
            <div className="flex items-center gap-1.5 font-medium">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
              </svg>
              <span>Lettre de motivation</span>
            </div>

            <div className="flex items-center gap-1.5 font-medium">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
              </svg>
              <span>Modèle IA Gemini-3.5</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
