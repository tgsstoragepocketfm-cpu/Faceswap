
import React, { useState, useEffect } from 'react';
import { AppView, Character, GenerationState } from './types';
import * as gemini from './services/geminiService';

// --- UI Components ---

const Header: React.FC<{ onBack?: () => void, title: string }> = ({ onBack, title }) => (
  <header className="fixed top-0 left-0 right-0 h-16 bg-[#0d0d0d] flex items-center px-4 z-50 border-b border-white/5 shadow-lg">
    {onBack && (
      <button onClick={onBack} className="mr-4 p-2 hover:bg-white/10 rounded-full transition-colors">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
    )}
    <h1 className="text-xl font-bold tracking-tight text-white/90">{title}</h1>
    <div className="ml-auto flex items-center gap-4">
      <svg className="w-6 h-6 text-white/40 cursor-pointer hover:text-white/80 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-red-600 to-orange-400 p-[1px] cursor-pointer">
        <div className="w-full h-full rounded-full bg-black overflow-hidden">
          <img src="https://picsum.photos/100/100" alt="Profile" />
        </div>
      </div>
    </div>
  </header>
);

const ProgressBar: React.FC<{ progress: number, label: string }> = ({ progress, label }) => (
  <div className="w-full space-y-2">
    <div className="flex justify-between text-[10px] text-white/40 uppercase tracking-[0.2em] font-black">
      <span>{label}</span>
      <span>{Math.round(progress)}%</span>
    </div>
    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
      <div 
        className="h-full pocketfm-bg-red shadow-[0_0_10px_rgba(229,9,20,0.5)] transition-all duration-500 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  </div>
);

// --- Main App Component ---

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LIBRARY);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [genState, setGenState] = useState<GenerationState>({
    originalImage: null,
    userImage: null,
    selectedCharacter: null,
    swappedImage: null
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState("Initializing...");
  const [consentGiven, setConsentGiven] = useState(false);
  const [progress, setProgress] = useState(0);

  // Initial Load: Characters for Episode 2
  useEffect(() => {
    const loadChars = async () => {
      setLoading(true);
      const chars = await gemini.generateCharacterLibrary();
      setCharacters(chars);
      setLoading(false);
    };
    loadChars();
  }, []);

  const handleCharacterSelect = (char: Character) => {
    setGenState(prev => ({ ...prev, selectedCharacter: char, originalImage: char.imageUrl }));
    setView(AppView.UPLOAD);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setGenState(prev => ({ ...prev, userImage: event.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const startFaceSwap = async () => {
    if (!consentGiven) {
      setError("Please provide consent to proceed.");
      return;
    }

    const anyWin = window as any;
    if (anyWin.aistudio) {
      const hasKey = await anyWin.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await anyWin.aistudio.openSelectKey();
      }
    }

    setView(AppView.PROCESSING);
    setError(null);
    setProgress(0);

    try {
      setProcessingStatus("Scanning Likeness...");
      setProgress(15);
      const validation = await gemini.validateUserImage(genState.userImage!);
      if (validation.error) throw new Error(validation.error);

      setProcessingStatus("Extracting Features...");
      setProgress(35);
      await new Promise(r => setTimeout(r, 800));

      setProcessingStatus("Mapping to character: " + genState.selectedCharacter!.name);
      setProgress(60);
      const result = await gemini.performFaceSwap(
        genState.originalImage!,
        genState.userImage!,
        genState.selectedCharacter!.name
      );

      if (!result) throw new Error("Processing failed. Please try again.");

      setProcessingStatus("Stitching Scene Assets...");
      setProgress(90);
      await new Promise(r => setTimeout(r, 1200));

      setGenState(prev => ({ ...prev, swappedImage: result }));
      setProgress(100);
      setView(AppView.RESULT);

    } catch (e: any) {
      setError(e.message || "An error occurred");
      setView(AppView.UPLOAD);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white selection:bg-red-500/30 pb-20 pt-16">
      <Header 
        title={view === AppView.LIBRARY ? "Pocket FM" : "Personalize Ep 2"} 
        onBack={view !== AppView.LIBRARY ? () => setView(AppView.LIBRARY) : undefined}
      />

      <main className="max-w-md mx-auto px-4 py-4">
        
        {/* VIEW: LIBRARY / HOME */}
        {view === AppView.LIBRARY && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="relative rounded-2xl overflow-hidden aspect-[4/5] group cursor-pointer shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5">
              <img 
                src="https://picsum.photos/seed/pocketfm2/800/1000" 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" 
                alt="Insta Empire" 
              />
              <div className="absolute inset-0 gradient-overlay flex flex-col justify-end p-6">
                <div className="flex items-center gap-2 mb-1">
                   <span className="bg-red-600 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">TOP 1</span>
                   <span className="text-xs font-bold text-white/60">DRAMA • EPISODE 2</span>
                </div>
                <h2 className="text-4xl font-black mb-4 tracking-tighter uppercase italic">INSTA EMPIRE</h2>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setView(AppView.PLAYER)}
                    className="flex-1 pocketfm-bg-red py-3.5 rounded-xl font-black uppercase text-sm flex items-center justify-center gap-2 active:scale-95 transition-all shadow-[0_10px_20px_rgba(229,9,20,0.3)]"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    Continue Play
                  </button>
                  <button className="w-14 h-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/10 hover:bg-white/20 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  </button>
                </div>
              </div>
            </div>

            <section className="bg-white/5 rounded-2xl p-5 border border-white/5 shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-black uppercase tracking-tight">Characters in Ep 2</h3>
                <span className="text-[10px] bg-white/10 px-2 py-1 rounded text-white/60 font-bold uppercase tracking-widest">X-Ray Active</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {loading ? (
                  [1,2,3,4].map(i => <div key={i} className="aspect-square bg-white/5 animate-pulse rounded-2xl" />)
                ) : (
                  characters.map(char => (
                    <div 
                      key={char.id} 
                      onClick={() => handleCharacterSelect(char)}
                      className="group cursor-pointer space-y-3"
                    >
                      <div className="aspect-[3/4] rounded-2xl overflow-hidden relative border border-white/5 group-hover:border-red-500/50 transition-all shadow-lg">
                        <img src={char.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={char.name} />
                        <div className="absolute top-2 right-2">
                           <div className="bg-black/60 backdrop-blur-md p-1.5 rounded-full border border-white/10 group-hover:bg-red-600 transition-colors">
                             <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                           </div>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                          <p className="text-xs font-black uppercase tracking-wide text-white">{char.name}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* VIEW: PLAYER (Simulation) */}
        {view === AppView.PLAYER && (
          <div className="flex flex-col h-[80vh] gap-6 animate-in slide-in-from-bottom-10 duration-500">
            <div className="relative aspect-video rounded-2xl bg-black overflow-hidden shadow-2xl border border-white/10">
              <img src="https://picsum.photos/seed/epi2/800/450" className="w-full h-full object-cover opacity-60" alt="Video" />
              <div className="absolute inset-0 flex items-center justify-center">
                <button className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-transform">
                  <svg className="w-10 h-10 ml-1 fill-white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                </button>
              </div>
              <button 
                onClick={() => setView(AppView.LIBRARY)}
                className="absolute top-4 right-4 bg-black/60 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full flex items-center gap-2 text-[10px] font-black uppercase tracking-wider"
              >
                <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
                X-RAY CHARACTERS
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter">Insta Empire</h2>
                  <p className="text-white/40 text-xs font-bold">EPISODE 2 • THE UNEXPECTED PARTY</p>
                </div>
                <div className="flex gap-4">
                  <svg className="w-6 h-6 text-white/40 hover:text-red-500 transition-colors cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                  <svg className="w-6 h-6 text-white/40 hover:text-white transition-colors cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                </div>
              </div>
              <div className="bg-white/5 p-5 rounded-2xl border border-white/5">
                <p className="text-sm text-white/60 leading-relaxed font-medium">
                  Bobby's secret is out. In this episode, the luxury party turns into a battlefield of secrets. Watch how the empire reacts.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VIEW: UPLOAD / CONSENT */}
        {view === AppView.UPLOAD && (
          <div className="space-y-8 animate-in slide-in-from-right-10 duration-500">
            <div className="text-center">
              <h2 className="text-3xl font-black uppercase tracking-tighter italic">Personalize {genState.selectedCharacter?.name}</h2>
              <p className="text-white/40 text-xs font-bold mt-2">UPLOAD YOUR FACE TO REWRITE THE STORY</p>
            </div>

            <div className="flex justify-center items-center gap-6 py-6">
              <div className="w-28 h-28 rounded-2xl overflow-hidden border border-white/10 grayscale opacity-40 shadow-inner">
                <img src={genState.selectedCharacter?.imageUrl} className="w-full h-full object-cover" alt="Target" />
              </div>
              <div className="flex flex-col items-center gap-2">
                 <div className="w-10 h-1 pocketfm-bg-red rounded-full" />
                 <svg className="w-6 h-6 text-red-600 animate-pulse" fill="currentColor" viewBox="0 0 24 24"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
              </div>
              <div className="relative w-32 h-32 rounded-2xl overflow-hidden border-2 border-dashed border-red-500/30 flex items-center justify-center group cursor-pointer bg-white/5 hover:bg-white/10 transition-colors shadow-2xl">
                {genState.userImage ? (
                  <img src={genState.userImage} className="w-full h-full object-cover animate-in zoom-in-50" alt="User" />
                ) : (
                  <label className="flex flex-col items-center cursor-pointer p-4 text-center">
                    <svg className="w-8 h-8 text-red-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    <span className="text-[10px] font-black tracking-widest uppercase">Selfie</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                  </label>
                )}
              </div>
            </div>

            <div className="bg-white/5 p-6 rounded-3xl space-y-5 border border-white/5 shadow-xl">
              <div className="flex items-start gap-4">
                <input 
                  type="checkbox" 
                  id="consent" 
                  checked={consentGiven} 
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-1 w-6 h-6 rounded-lg border-white/10 bg-black accent-red-600 cursor-pointer" 
                />
                <label htmlFor="consent" className="text-[11px] text-white/50 leading-relaxed font-medium">
                  I explicitly provide consent for using my photo for face replacement and processing via Pocket FM's AI systems. 
                  My image will not be permanently stored beyond the processing lifecycle.
                </label>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                {['No Celebrity', 'Safe Content', 'HD Only', 'GDPR Ready'].map(tag => (
                  <span key={tag} className="text-[9px] font-black bg-white/5 px-2 py-1 rounded border border-white/5 text-white/40 uppercase tracking-tighter">{tag}</span>
                ))}
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-600/10 border border-red-600/30 rounded-2xl text-xs text-red-400 font-bold flex items-center gap-3 animate-in fade-in">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                {error}
              </div>
            )}

            <button 
              disabled={!genState.userImage || !consentGiven}
              onClick={startFaceSwap}
              className="w-full pocketfm-bg-red py-4.5 rounded-2xl font-black uppercase text-lg disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed shadow-[0_20px_40px_rgba(229,9,20,0.3)] active:scale-95 transition-all"
            >
              Generate AI Avatar
            </button>
          </div>
        )}

        {/* VIEW: PROCESSING */}
        {view === AppView.PROCESSING && (
          <div className="h-[70vh] flex flex-col items-center justify-center space-y-12 animate-in fade-in duration-1000">
            <div className="relative group">
              <div className="w-56 h-56 rounded-[2.5rem] border border-white/10 overflow-hidden relative shadow-[0_0_100px_rgba(229,9,20,0.2)]">
                <img src={genState.userImage!} className="w-full h-full object-cover opacity-40 blur-md scale-110" alt="Processing" />
                <div className="absolute inset-0 bg-gradient-to-t from-red-600/30 via-transparent to-transparent animate-pulse" />
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="relative">
                      <div className="w-20 h-20 border-[6px] border-white/5 rounded-full" />
                      <div className="absolute top-0 w-20 h-20 border-[6px] border-t-red-600 border-transparent rounded-full animate-spin" />
                   </div>
                </div>
              </div>
              <div className="absolute -top-4 -left-4 w-12 h-12 bg-red-600/20 blur-2xl rounded-full animate-pulse" />
              <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-red-600/20 blur-2xl rounded-full animate-pulse delay-700" />
              <div className="absolute top-0 left-0 w-full h-[2px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,1)] animate-[scan_2.5s_ease-in-out_infinite]" />
            </div>

            <div className="w-full space-y-8 max-w-[280px]">
              <div className="text-center space-y-3">
                <h2 className="text-3xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-white via-white/80 to-white/40 bg-clip-text text-transparent">Personalizing</h2>
                <div className="flex items-center justify-center gap-2">
                   <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-ping" />
                   <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">{processingStatus}</p>
                </div>
              </div>
              <ProgressBar progress={progress} label="Deep Swap Matrix" />
            </div>
          </div>
        )}

        {/* VIEW: RESULT */}
        {view === AppView.RESULT && (
          <div className="space-y-8 animate-in zoom-in-95 duration-1000">
             <div className="text-center">
              <h2 className="text-3xl font-black uppercase tracking-tighter italic">Your Epic Reveal!</h2>
              <p className="text-white/40 text-xs font-bold mt-2">YOU ARE NOW {genState.selectedCharacter?.name}</p>
            </div>

            <div className="relative aspect-square rounded-[2rem] bg-black overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.8)] border border-white/10 group">
              <img src={genState.swappedImage!} className="w-full h-full object-cover" alt="Personalized Result" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 bg-black/40 scale-105">
                <button 
                  onClick={() => setView(AppView.PLAYER)}
                  className="w-20 h-20 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center shadow-2xl hover:bg-white/20 transition-all active:scale-90"
                >
                  <svg className="w-10 h-10 ml-1 fill-white" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                </button>
              </div>
              <div className="absolute top-6 left-6 flex flex-col gap-2">
                <span className="bg-red-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">PREMIUM SWAP</span>
                <span className="bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">4K RENDER</span>
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => setView(AppView.PLAYER)}
                className="flex-1 pocketfm-bg-red py-4.5 rounded-2xl font-black uppercase text-sm shadow-[0_15px_30px_rgba(229,9,20,0.3)] active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                Watch Episode 2
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
              <button className="w-16 h-16 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center active:scale-95 transition-all hover:bg-white/10">
                <svg className="w-7 h-7 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <button 
                onClick={() => setView(AppView.LIBRARY)}
                className="w-full bg-white/5 text-white/40 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest border border-white/5 hover:bg-white/10 transition-all"
              >
                New Episode
              </button>
              <button 
                onClick={() => {
                  setGenState(prev => ({ ...prev, swappedImage: null }));
                  setView(AppView.UPLOAD);
                }}
                className="w-full bg-white/5 text-white/40 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest border border-white/5 hover:bg-white/10 transition-all"
              >
                Change Face
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav Simulation */}
      <nav className="fixed bottom-0 left-0 right-0 h-18 bg-[#0d0d0d]/90 backdrop-blur-2xl border-t border-white/5 flex items-center justify-around px-4 z-50 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        {[
          { label: 'Home', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', active: view === AppView.LIBRARY },
          { label: 'Episodes', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253', active: false },
          { label: 'Studio', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10', active: view !== AppView.LIBRARY && view !== AppView.PLAYER },
          { label: 'My Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', active: false },
        ].map((nav, idx) => (
          <button key={idx} className={`flex flex-col items-center gap-1.5 transition-all ${nav.active ? 'text-red-600 scale-110' : 'text-white/20 hover:text-white/60'}`}>
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d={nav.icon}/></svg>
            <span className="text-[9px] font-black uppercase tracking-tighter">{nav.label}</span>
          </button>
        ))}
      </nav>

      <style>{`
        @keyframes scan {
          0% { top: 0%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
        .animate-in { animation: enter 0.6s cubic-bezier(0.23, 1, 0.32, 1); }
        @keyframes enter {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default App;
