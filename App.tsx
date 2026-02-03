
import React, { useState, useEffect, useRef } from 'react';
import { AppTab, ContentIdea, TrendAnalysis } from './types';
import { researchTikTokTrends, generateIdeas, generateScript, generateCaptionFromImage } from './services/geminiService';

// --- Pattern Lock Component ---
const PatternLock: React.FC<{ 
  onComplete: (pattern: string) => void, 
  headerText?: string,
  error?: boolean 
}> = ({ onComplete, headerText = "Gambarkan Pola", error }) => {
  const [activeNodes, setActiveNodes] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const getIdxFromPoint = (x: number, y: number) => {
    if (!containerRef.current) return -1;
    const rect = containerRef.current.getBoundingClientRect();
    const cellSize = rect.width / 3;
    const col = Math.floor((x - rect.left) / cellSize);
    const row = Math.floor((y - rect.top) / cellSize);
    if (col < 0 || col > 2 || row < 0 || row > 2) return -1;
    return row * 3 + col;
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setActiveNodes([]);
    const point = 'touches' in e ? (e as React.TouchEvent).touches[0] : (e as React.MouseEvent);
    const idx = getIdxFromPoint(point.clientX, point.clientY);
    if (idx !== -1) setActiveNodes([idx]);
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const point = 'touches' in e ? (e as React.TouchEvent).touches[0] : (e as React.MouseEvent);
    const idx = getIdxFromPoint(point.clientX, point.clientY);
    if (idx !== -1 && !activeNodes.includes(idx)) {
      setActiveNodes(prev => [...prev, idx]);
    }
  };

  const handleEnd = () => {
    if (activeNodes.length > 1) {
      onComplete(activeNodes.join(''));
    }
    setIsDrawing(false);
    if (activeNodes.length <= 1) setActiveNodes([]);
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 animate-fadeIn">
      <h3 className={`text-sm font-black uppercase tracking-[0.3em] mb-12 transition-colors ${error ? 'text-red-500 animate-bounce' : 'text-gray-400'}`}>
        {error ? 'POLA SALAH!' : headerText}
      </h3>
      <div 
        ref={containerRef}
        className="relative grid grid-cols-3 gap-8 p-4 touch-none select-none"
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      >
        <svg className="absolute inset-0 pointer-events-none w-full h-full z-0">
          {activeNodes.map((node, i) => {
            if (i === 0) return null;
            const prev = activeNodes[i-1];
            const x1 = (prev % 3) * 33.33 + 16.66;
            const y1 = Math.floor(prev / 3) * 33.33 + 16.66;
            const x2 = (node % 3) * 33.33 + 16.66;
            const y2 = Math.floor(node / 3) * 33.33 + 16.66;
            return (
              <line 
                key={i} 
                x1={`${x1}%`} y1={`${y1}%`} x2={`${x2}%`} y2={`${y2}%`} 
                stroke={error ? '#ef4444' : '#25F4EE'} 
                strokeWidth="4" 
                strokeLinecap="round"
                className="drop-shadow-[0_0_8px_rgba(37,244,238,0.5)]"
              />
            );
          })}
        </svg>
        {[...Array(9)].map((_, i) => (
          <div 
            key={i} 
            className={`w-12 h-12 rounded-full border-2 transition-all duration-300 z-10 flex items-center justify-center
              ${activeNodes.includes(i) 
                ? (error ? 'bg-red-500 border-red-400 scale-125' : 'bg-cyan-400 border-cyan-300 scale-125 shadow-[0_0_15px_rgba(37,244,238,0.8)]') 
                : 'bg-white/5 border-white/20'}`}
          >
            <div className={`w-2 h-2 rounded-full ${activeNodes.includes(i) ? 'bg-white' : 'bg-white/20'}`}></div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- IdeaCard Component ---
const IdeaCard: React.FC<{ 
  idea: ContentIdea, 
  profileName: string, 
  onSave?: () => void, 
  onRemove?: () => void, 
  isSaved: boolean,
  onApiError?: (error: any) => void
}> = ({ idea, profileName, onSave, onRemove, isSaved, onApiError }) => {
  const [script, setScript] = useState<string | null>(null);
  const [loadingScript, setLoadingScript] = useState(false);
  const [showScript, setShowScript] = useState(false);

  const handleCopy = () => {
    const text = `STRATEGI KONTEN TIKTOK PMI\nBRAND: ${profileName}\n\nJUDUL: ${idea.title.toUpperCase()}\n\n[HOOK ATM]\n${idea.hook}\n\n[KONSEP]\n${idea.concept}\n\n[VISUAL]\n${idea.visualStyle}\n\n[AUDIO]\n${idea.audioSuggestion}${script ? `\n\n[SKRIP LENGKAP]\n${script}` : ''}`;
    navigator.clipboard.writeText(text);
    alert("Strategi disalin!");
  };

  const handleGenerateScript = async () => {
    if (script) { setShowScript(!showScript); return; }
    setLoadingScript(true);
    try {
      const generated = await generateScript(idea);
      setScript(generated);
      setShowScript(true);
    } catch (error: any) {
      if (onApiError) onApiError(error);
      else alert("Gagal membuat skrip.");
    } finally { setLoadingScript(false); }
  };

  return (
    <div className="glass-card rounded-3xl overflow-hidden border border-white/10 transition-all hover:bg-white/[0.04] group shadow-2xl">
      <div className="p-8">
        <h3 className="text-xl md:text-2xl font-black text-white mb-2 leading-tight uppercase tracking-tight">{idea.title}</h3>
        <div className="flex items-center gap-3 mb-6">
          <span className="text-[9px] bg-pink-500 text-white px-2 py-0.5 rounded font-black uppercase tracking-widest">PMI FYP</span>
          <span className="text-[9px] bg-white/10 text-gray-400 px-2 py-0.5 rounded border border-white/5 font-black uppercase tracking-widest">DURASI: {idea.estimatedDuration}</span>
        </div>
        <div className="bg-gradient-to-br from-cyan-500/20 to-transparent p-6 rounded-2xl border border-cyan-500/30 mb-6">
          <p className="italic text-white font-black text-lg">"{idea.hook}"</p>
        </div>
        {showScript && script && (
          <div className="mb-6 bg-black/40 border border-cyan-500/30 rounded-2xl p-6 whitespace-pre-wrap text-sm text-gray-300">
            {script}
          </div>
        )}
        <div className="flex gap-3">
          <button onClick={handleGenerateScript} disabled={loadingScript} className="flex-1 py-4 bg-pink-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-pink-500 text-white">
            {loadingScript ? 'GENERATING...' : (showScript ? 'HIDE SCRIPT' : '🎬 SKRIP')}
          </button>
          <button onClick={handleCopy} className="px-6 bg-white/10 rounded-xl border border-white/5">📋</button>
          {!isSaved ? (
            <button onClick={onSave} className="flex-1 bg-white text-black py-4 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-cyan-400">📌 SIMPAN</button>
          ) : (
            <button onClick={onRemove} className="flex-1 border border-red-500/50 text-red-500 py-4 rounded-xl font-black text-xs uppercase tracking-widest">HAPUS</button>
          )}
        </div>
      </div>
    </div>
  );
};

// --- Main App ---
export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.RESEARCH);
  const [profileName, setProfileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [trendResults, setTrendResults] = useState<TrendAnalysis | null>(null);
  const [generatedIdeas, setGeneratedIdeas] = useState<ContentIdea[]>([]);
  const [savedIdeas, setSavedIdeas] = useState<ContentIdea[]>([]);
  const [hasKey, setHasKey] = useState(false);

  // Vision States
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('');

  // Pattern Auth States
  const [isLocked, setIsLocked] = useState(false);
  const [savedPattern, setSavedPattern] = useState<string | null>(null);
  const [isSettingPattern, setIsSettingPattern] = useState(false);
  const [patternError, setPatternError] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('toktrend-saved');
    if (stored) setSavedIdeas(JSON.parse(stored));
    const pattern = localStorage.getItem('app-pattern');
    if (pattern) { setSavedPattern(pattern); setIsLocked(true); }
    if (window.aistudio?.hasSelectedApiKey) {
      window.aistudio.hasSelectedApiKey().then(setHasKey);
    }
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageMime(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setGeneratedCaption(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateCaption = async () => {
    if (!selectedImage) return;
    setLoading(true);
    try {
      const base64Data = selectedImage.split(',')[1];
      const caption = await generateCaptionFromImage(base64Data, imageMime);
      setGeneratedCaption(caption);
    } catch (error: any) {
      await handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenApiKeyDialog = async () => {
    if (window.aistudio?.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setHasKey(true);
      } catch (err) { console.error(err); }
    }
  };

  const handleLogin = (pattern: string) => {
    if (pattern === savedPattern) { setIsLocked(false); setPatternError(false); }
    else { setPatternError(true); setTimeout(() => setPatternError(false), 1000); }
  };

  const handleSetPattern = (pattern: string) => {
    localStorage.setItem('app-pattern', pattern);
    setSavedPattern(pattern); setIsSettingPattern(false);
    alert("Pola keamanan berhasil disimpan!");
  };

  const clearPattern = () => {
    if (confirm("Hapus proteksi pola keamanan?")) {
      localStorage.removeItem('app-pattern'); setSavedPattern(null);
    }
  };

  const handleApiError = async (error: any) => {
    if (error.message?.includes("Requested entity was not found.")) {
      setHasKey(false); await handleOpenApiKeyDialog();
    } else { alert("Terjadi kesalahan pada API Gemini."); }
  };

  const handleResearch = async () => {
    if (!profileName.trim()) return;
    setLoading(true);
    try {
      const results = await researchTikTokTrends(profileName);
      setTrendResults(results);
      setActiveTab(AppTab.RESEARCH);
    } catch (error: any) { await handleApiError(error); }
    finally { setLoading(false); }
  };

  const handleGenerateIdeas = async () => {
    setLoading(true);
    try {
      const ideas = await generateIdeas(profileName, trendResults?.summary || "");
      setGeneratedIdeas(ideas); setActiveTab(AppTab.GENERATOR);
    } catch (error: any) { await handleApiError(error); }
    finally { setLoading(false); }
  };

  if (isLocked) {
    return (
      <div className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center">
        <div className="w-16 h-16 tiktok-gradient rounded-full mb-8 flex items-center justify-center font-black text-2xl shadow-2xl">C</div>
        <h2 className="text-xl font-bold mb-2 tracking-tight">AI GENERATE CBM</h2>
        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] mb-12">Authorized Access Only</p>
        <PatternLock onComplete={handleLogin} error={patternError} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      <header className="p-6 border-b border-white/10 flex justify-between items-center sticky top-0 bg-black/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 tiktok-gradient rounded-full flex items-center justify-center font-bold text-xl shadow-lg">C</div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">AI CBM</h1>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em]">PMI Placement Strategist</p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-8">
        <div className="flex gap-6 mb-8 border-b border-white/5 overflow-x-auto no-scrollbar">
          {[
            { id: AppTab.RESEARCH, label: 'RISET', icon: '📊' },
            { id: AppTab.GENERATOR, label: 'ATM IDE', icon: '💡' },
            { id: AppTab.CAPTION, label: 'CAPTION', icon: '📝' },
            { id: AppTab.SAVED, label: 'SAVED', icon: '📂' },
            { id: AppTab.SETTINGS, label: 'PENGATURAN', icon: '⚙️' },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as AppTab)} className={`pb-4 px-1 text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id ? 'border-b-2 border-pink-500 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-6">
          {activeTab === AppTab.RESEARCH && (
            <div className="animate-fadeIn">
              <div className="glass-card rounded-2xl p-6 mb-8 border border-white/10">
                <h2 className="text-sm font-bold mb-4 text-gray-400 uppercase tracking-widest">Dashboard Riset Konten PMI</h2>
                <div className="flex flex-col md:flex-row gap-3">
                  <input type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-4 outline-none focus:border-pink-500 transition-all font-semibold" />
                  <button onClick={handleResearch} disabled={loading} className="tiktok-gradient px-10 py-4 rounded-xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] transition-all disabled:opacity-50">
                    {loading ? 'ANALYZING...' : 'ANALISIS TREN'}
                  </button>
                </div>
              </div>
              {trendResults && (
                <div className="space-y-6">
                  <div className="glass-card rounded-2xl p-8 border-t border-cyan-500/30">
                    <h3 className="text-xl font-black uppercase mb-6">Hasil Riset Pasar PMI</h3>
                    <div className="prose prose-invert max-w-none text-gray-300 leading-relaxed whitespace-pre-wrap text-sm border-l-2 border-white/10 pl-6">{trendResults.summary}</div>
                  </div>
                  <button onClick={handleGenerateIdeas} className="w-full bg-white text-black py-5 rounded-2xl font-black text-lg uppercase tracking-widest hover:bg-cyan-400">GENERATE STRATEGI ATM</button>
                </div>
              )}
            </div>
          )}

          {activeTab === AppTab.GENERATOR && (
            <div className="grid grid-cols-1 gap-8 animate-fadeIn">
              {generatedIdeas.map((idea) => <IdeaCard key={idea.id} idea={idea} profileName={profileName} onSave={() => { setSavedIdeas(p => [...p, idea]); localStorage.setItem('toktrend-saved', JSON.stringify([...savedIdeas, idea])); }} isSaved={false} onApiError={handleApiError} />)}
            </div>
          )}

          {activeTab === AppTab.CAPTION && (
            <div className="animate-fadeIn space-y-6">
              <div className="glass-card rounded-3xl p-8 border border-white/10">
                <h3 className="text-2xl font-black uppercase tracking-tight mb-8">Caption AI Generator</h3>
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/10 rounded-3xl hover:border-cyan-500/50 transition-all cursor-pointer relative overflow-hidden group">
                  {selectedImage ? (
                    <img src={selectedImage} alt="Preview" className="max-h-64 rounded-xl shadow-2xl mb-4" />
                  ) : (
                    <div className="text-center">
                      <div className="text-5xl mb-4">📸</div>
                      <p className="text-xs font-black uppercase tracking-widest text-gray-500">Klik untuk upload foto kegiatan PMI</p>
                    </div>
                  )}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
                {selectedImage && (
                  <button 
                    onClick={handleGenerateCaption} 
                    disabled={loading}
                    className="w-full mt-6 tiktok-gradient py-5 rounded-2xl font-black text-lg uppercase tracking-widest hover:scale-[1.01] transition-all disabled:opacity-50"
                  >
                    {loading ? 'ANALYZING IMAGE...' : 'BUAT CAPTION VIRAL'}
                  </button>
                )}
              </div>

              {generatedCaption && (
                <div className="glass-card rounded-3xl p-8 border border-cyan-500/30 animate-fadeIn">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-xs font-black uppercase tracking-widest text-cyan-400">Variasi Caption AI</h4>
                    <button 
                      onClick={() => { navigator.clipboard.writeText(generatedCaption); alert("Caption disalin!"); }}
                      className="px-4 py-2 bg-white/5 rounded-lg text-xs font-bold border border-white/10 hover:bg-white/10 transition-all"
                    >
                      Salin Semua
                    </button>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none text-gray-300 whitespace-pre-wrap leading-relaxed">
                    {generatedCaption}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === AppTab.SAVED && (
            <div className="grid grid-cols-1 gap-8 animate-fadeIn">
              {savedIdeas.map((idea) => <IdeaCard key={idea.id} idea={idea} profileName={profileName} onRemove={() => { const u = savedIdeas.filter(i => i.id !== idea.id); setSavedIdeas(u); localStorage.setItem('toktrend-saved', JSON.stringify(u)); }} isSaved={true} onApiError={handleApiError} />)}
            </div>
          )}

          {activeTab === AppTab.SETTINGS && (
            <div className="animate-fadeIn space-y-6">
              <div className="glass-card rounded-3xl p-8 border border-white/10">
                <h3 className="text-2xl font-black uppercase tracking-tight mb-8">Keamanan & API</h3>
                <div className="space-y-6">
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                    <h4 className="text-xs font-black uppercase tracking-widest text-pink-500 mb-4">Proteksi Aplikasi (Pola)</h4>
                    {isSettingPattern ? (
                      <div className="bg-black/50 p-4 rounded-xl">
                        <PatternLock onComplete={handleSetPattern} headerText="Tentukan Pola Baru" />
                        <button onClick={() => setIsSettingPattern(false)} className="w-full mt-4 text-xs text-gray-500 uppercase font-black">Batal</button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        <button onClick={() => setIsSettingPattern(true)} className="w-full py-4 bg-pink-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-pink-500 transition-all">
                          {savedPattern ? 'GANTI POLA LOGIN' : 'AKTIFKAN POLA LOGIN'}
                        </button>
                        {savedPattern && (
                          <button onClick={clearPattern} className="w-full py-4 bg-red-500/10 text-red-500 rounded-xl font-black text-xs uppercase tracking-widest border border-red-500/20">
                            NONAKTIFKAN PROTEKSI
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/10">
                    <h4 className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-4">Gemini Intelligence</h4>
                    <button onClick={handleOpenApiKeyDialog} className="w-full py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-cyan-400 transition-all">
                      {hasKey ? 'GANTI API KEY' : 'HUBUNGKAN API KEY'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-black/90 border-t border-white/5 flex justify-around p-4 z-50 backdrop-blur-2xl">
        {[
          { id: AppTab.RESEARCH, label: 'RISET', icon: '📊' }, 
          { id: AppTab.GENERATOR, label: 'ATM', icon: '💡' }, 
          { id: AppTab.CAPTION, label: 'CPTN', icon: '📝' },
          { id: AppTab.SAVED, label: 'SAVED', icon: '📂' }, 
          { id: AppTab.SETTINGS, label: 'SET', icon: '⚙️' }
        ].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as AppTab)} className={`flex flex-col items-center gap-1 transition-all ${activeTab === tab.id ? 'text-pink-400 scale-110' : 'text-gray-600'}`}>
            <span className="text-xl">{tab.icon}</span>
            <span className="text-[9px] font-black uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
