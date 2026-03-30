import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, Scissors, Play, Download, Loader2, Video, CheckCircle2, 
  AlertCircle, Layout, Sparkles, Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { extractFrames, recordClip, formatTime, joinClips } from './lib/videoUtils';
import { analyzeGameplay, GameEvent } from './lib/aiUtils';
import { GAME_CONFIGS, WEBSITE_LOGO } from './constants';
import { db } from './firebase';
import { doc, setDoc, getDocs, collection, query, where, getDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { auth } from './firebase';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email || undefined,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) errorMessage = `Firestore Error: ${parsed.error}`;
      } catch (e) {
        errorMessage = this.state.error.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-8 text-center">
          <div className="max-w-md space-y-6">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <h2 className="text-3xl font-black uppercase tracking-tighter italic">System Error</h2>
            <p className="text-gray-400 text-sm font-mono bg-white/5 p-4 border border-white/10">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-8 py-3 bg-white text-black font-black uppercase tracking-widest hover:bg-gray-200"
            >
              Reboot System
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

type AppState = 'idle' | 'extracting' | 'analyzing' | 'done' | 'joining' | 'error';
type View = 'clipper' | 'extra-tools';

type Clip = {
  id: string;
  start: number;
  end: number;
  eventTime: number;
  thumbnail?: string;
  isRecording?: boolean;
  type: string;
  confidence: number;
  label: string;
};

export default function App() {
  const { user } = useAuth();
  const [username, setUsername] = useState<string | null>(null);
  const [view, setView] = useState<View>('clipper');

  useEffect(() => {
    if (user) {
      const fetchUsername = async () => {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          setUsername(userSnap.data().username);
        }
      };
      fetchUsername();
    } else {
      setUsername(null);
    }
  }, [user]);
  const [appState, setAppState] = useState<AppState>('idle');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selectedClipIds, setSelectedClipIds] = useState<Set<string>>(new Set());
  const [activeClip, setActiveClip] = useState<Clip | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  
  const videoRef = useRef<HTMLVideoElement>(null);

  // Get selected game from window (set by index.html)
  const [game, setGame] = useState<string>(() => {
    const g = (window as any).selectedGame || 'Valorant';
    return GAME_CONFIGS[g] ? g : 'Valorant';
  });
  
  const [subMode, setSubMode] = useState<string>(() => {
    return (window as any).selectedSubMode || '';
  });
  
  const [playerUsername, setPlayerUsername] = useState<string>(() => {
    return (window as any).playerUsername || '';
  });

  useEffect(() => {
    const checkGame = () => {
      const g = (window as any).selectedGame;
      const sm = (window as any).selectedSubMode;
      const u = (window as any).playerUsername;
      if (g && g !== game && GAME_CONFIGS[g]) setGame(g);
      if (sm && sm !== subMode) setSubMode(sm);
      if (u && u !== playerUsername) setPlayerUsername(u);
    };
    const interval = setInterval(checkGame, 500);
    return () => clearInterval(interval);
  }, [game, subMode, playerUsername]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setAppState('extracting');
    setProgress(0);
    setErrorMsg('');

    try {
      const frames = await extractFrames(file, 2, (p) => setProgress(p));
      
      setAppState('analyzing');
      setIsAnalyzing(true);
      setProgress(0);
      
      const apiKey = process.env.API_KEY || import.meta.env.VITE_API_KEY;
      if (!apiKey) {
        setErrorMsg('Edynix Vision Core Key is missing. Please configure it in the settings.');
        setAppState('error');
        setIsAnalyzing(false);
        return;
      }

      let killCount = 0;
      let deathCount = 0;
      let knockCount = 0;
      let snipeCount = 0;
      let bedBreakCount = 0;
      let finalKillCount = 0;

      await analyzeGameplay(
        frames, 
        apiKey, 
        game, 
        username,
        (p) => setProgress(p),
        (event) => {
          const t = event.timestamp;
          const start = Math.max(0, t - 10);
          const end = t + 2;
          
          const thumbFrame = frames.find(f => f.time === t) || frames.find(f => f.time >= start);
          
          let label = '';
          if (event.type === 'kill') {
            killCount++;
            label = `Kill #${killCount}`;
          } else if (event.type === 'death') {
            deathCount++;
            label = `Death #${deathCount}`;
          } else if (event.type === 'knock') {
            knockCount++;
            label = `Knock #${knockCount}`;
          } else if (event.type === 'snipe') {
            snipeCount++;
            label = `Snipe #${snipeCount}`;
          } else if (event.type === 'victory') {
            label = `Victory Royale!`;
          } else if (event.type === 'bed_break') {
            bedBreakCount++;
            label = `Bed Broken #${bedBreakCount}`;
          } else if (event.type === 'final_kill') {
            finalKillCount++;
            label = `Final Kill #${finalKillCount}`;
          } else {
            label = `Event`;
          }

          const newClip: Clip = {
            id: `clip-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            start,
            end,
            eventTime: t,
            thumbnail: thumbFrame ? `data:image/jpeg;base64,${thumbFrame.data}` : undefined,
            type: event.type,
            confidence: event.confidence,
            label
          };

          setClips(prev => {
            const updated = [...prev, newClip].sort((a, b) => a.start - b.start);
            if (prev.length === 0) {
              setActiveClip(newClip);
            }
            return updated;
          });
          setSelectedClipIds(prev => new Set([...prev, newClip.id]));
          setAppState(current => current === 'analyzing' ? 'done' : current);
        },
        subMode
      );
      
      setIsAnalyzing(false);
      setAppState('done');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'An error occurred during processing.');
      setIsAnalyzing(false);
      setAppState('error');
    }
  };

  const saveClipToAccount = async (clip: Clip) => {
    if (!user) {
      alert('Please login to save clips.');
      return;
    }
    const clipName = prompt("Enter a name for your clip:", clip.label || "My Highlight");
    if (clipName) {
      const clipId = `clip-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      try {
        console.log('Saving clip to Firestore:', { clipId, userId: user.uid, name: clipName });
        await setDoc(doc(db, 'clips', clipId), {
          id: clipId,
          userId: user.uid,
          name: clipName,
          downloadUrl: '#', 
          thumbnail: clip.thumbnail || '',
          createdAt: new Date().toISOString(),
          game: game,
          label: clip.label
        });
        alert('Clip saved to your account! You can view it in the "Your Clips" section.');
      } catch (err: any) {
        handleFirestoreError(err, OperationType.WRITE, `clips/${clipId}`);
      }
    }
  };

  const handleDownload = async (clip: Clip) => {
    if (!videoFile) return;
    setClips(prev => prev.map(c => c.id === clip.id ? { ...c, isRecording: true } : c));
    
    try {
      const blob = await recordClip(videoFile, clip.start, clip.end);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${game.toLowerCase()}-${clip.type}-${clip.id}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download clip.');
    } finally {
      setClips(prev => prev.map(c => c.id === clip.id ? { ...c, isRecording: false } : c));
    }
  };

  const handleJoinClips = async () => {
    if (!videoFile || selectedClipIds.size === 0) return;

    setAppState('joining');
    setProgress(0);

    try {
      const selectedClips = clips.filter(c => selectedClipIds.has(c.id));
      const mappedClips = selectedClips.map(c => ({
        start: c.start,
        end: c.end
      }));
      const blob = await joinClips(videoFile, mappedClips, (p) => setProgress(p));
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${game.toLowerCase()}-montage.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setAppState('done');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to join clips.');
      setAppState('error');
    }
  };

  const toggleClipSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedClipIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Handle looping the active clip
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeClip) return;

    const handleTimeUpdate = () => {
      if (video.currentTime >= activeClip.end) {
        video.currentTime = activeClip.start;
        video.play();
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, [activeClip]);

  useEffect(() => {
    if (videoRef.current && activeClip) {
      videoRef.current.currentTime = activeClip.start;
      videoRef.current.play().catch(e => console.log('Autoplay prevented', e));
    }
  }, [activeClip]);

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen bg-black text-white font-sans overflow-hidden">
        {/* Header */}
        <header className="border-b border-white/10 bg-black/80 backdrop-blur-2xl px-[60px] py-5 flex items-center justify-between z-50">
          <div className="flex items-center gap-4 cursor-pointer group" onClick={() => (window as any).showHome()}>
            <img src={WEBSITE_LOGO} alt="Logo" className="w-10 h-10 rounded-none shadow-[0_0_20px_rgba(255,255,255,0.1)] group-hover:scale-110 transition-transform" />
            <span className="font-black tracking-widest text-2xl uppercase italic">Edynix</span>
          </div>

          <nav className="flex items-center gap-10">
            <NavButton label="Home" onClick={() => (window as any).showHome()} />
            <NavButton label="EdynixAI" onClick={() => (window as any).showEdynixAI()} />
            <NavButton label="Editor" active={view === 'clipper'} onClick={() => setView('clipper')} />
            <NavButton label="Extra Tools" onClick={() => (window as any).showMoreTools()} />
            <NavButton label="Contact" onClick={() => (window as any).showContact()} />
          </nav>
        </header>

        {/* Main Content */}
        <main className="flex-grow overflow-y-auto relative bg-black">
          <AnimatePresence mode="wait">
            {view === 'clipper' && (
              <motion.div 
                key="clipper"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-8 max-w-7xl mx-auto"
              >
                {appState === 'idle' && (
                  <div className="max-w-3xl mx-auto mt-12 text-center">
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="space-y-6"
                    >
                      <h1 className="text-6xl font-black uppercase tracking-widest leading-none drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                        Upload. Analyze. <span className="text-gray-500">Clip.</span>
                      </h1>
                      <p className="text-gray-400 text-lg uppercase tracking-[0.2em] font-bold">
                        Game: {game} • {username || 'Guest'}
                      </p>
                      
                      <label className="block w-full aspect-[21/9] border border-white/20 bg-white/[0.02] backdrop-blur-md hover:bg-white/[0.05] hover:border-white/40 transition-all cursor-pointer group relative overflow-hidden rounded-none">
                        <input type="file" accept="video/*" className="hidden" onChange={handleFileUpload} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12">
                          <div className="w-24 h-24 rounded-none border border-white/20 flex items-center justify-center mb-8 group-hover:scale-105 transition-all duration-500 bg-black/40 backdrop-blur-md shadow-[0_0_50px_rgba(255,255,255,0.05)]">
                            <Upload className="w-10 h-10 text-white/80 group-hover:text-white transition-colors" />
                          </div>
                          <h3 className="text-3xl font-black uppercase tracking-widest">Drop your gameplay</h3>
                          <p className="text-[10px] text-gray-500 mt-4 uppercase tracking-[0.4em] font-black opacity-60">MP4 • WebM • MOV (Max 5GB)</p>
                        </div>
                        
                        {/* Decorative corners */}
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/20" />
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20" />
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/20" />
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/20" />
                      </label>

                      <div className="grid grid-cols-3 gap-6 pt-12">
                        <div className="p-6 border border-white/5 bg-white/[0.01] rounded-2xl text-left">
                          <p className="text-[9px] text-gray-600 uppercase tracking-[0.2em] font-black mb-2">Step 01</p>
                          <p className="text-xs font-black uppercase tracking-widest">Upload VOD</p>
                        </div>
                        <div className="p-6 border border-white/5 bg-white/[0.01] rounded-2xl text-left">
                          <p className="text-[9px] text-gray-600 uppercase tracking-[0.2em] font-black mb-2">Step 02</p>
                          <p className="text-xs font-black uppercase tracking-widest">AI Analysis</p>
                        </div>
                        <div className="p-6 border border-white/5 bg-white/[0.01] rounded-2xl text-left">
                          <p className="text-[9px] text-gray-600 uppercase tracking-[0.2em] font-black mb-2">Step 03</p>
                          <p className="text-xs font-black uppercase tracking-widest">Get Clips</p>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}

                {(appState === 'extracting' || appState === 'analyzing' || appState === 'joining') && (
                  <div className="mt-24 max-w-md mx-auto text-center space-y-12">
                    <div className="relative w-40 h-40 mx-auto">
                      <svg className="w-full h-full text-white" viewBox="0 0 100 100">
                        <circle className="text-white/5" strokeWidth="2" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" />
                        <circle 
                          className="text-white transition-all duration-500 ease-out" 
                          strokeWidth="2" 
                          strokeDasharray={283}
                          strokeDashoffset={283 - (283 * progress)}
                          strokeLinecap="round" 
                          stroke="currentColor" 
                          fill="transparent" 
                          r="45" cx="50" cy="50" 
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-black tracking-tighter">{Math.round(progress * 100)}%</span>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Progress</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-3xl font-black uppercase tracking-tighter italic">
                        {appState === 'extracting' ? 'Extracting' : 
                         appState === 'analyzing' ? 'Analyzing' : 
                         'Finalizing'}
                      </h3>
                      <p className="text-gray-500 text-xs uppercase tracking-[0.3em] font-bold">
                        Edynix AI is processing your gameplay
                      </p>
                    </div>
                  </div>
                )}

                {(appState === 'done' || appState === 'joining') && (
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
                    <div className="lg:col-span-3 space-y-8">
                      <div className="aspect-video bg-black border border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative group">
                        {videoUrl && <video ref={videoRef} src={videoUrl} className="w-full h-full object-contain" controls />}
                        {activeClip && (
                          <div className="absolute top-6 left-6 bg-black/90 backdrop-blur-md px-4 py-2 border border-white/10 flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                            <span className="text-xs font-black uppercase tracking-widest italic">{activeClip.label}</span>
                          </div>
                        )}
                      </div>
                      
                      {activeClip && (
                        <div className="flex items-center justify-between bg-white/[0.02] p-8 border border-white/5">
                          <div>
                            <h3 className="font-black text-3xl uppercase tracking-tighter italic">{activeClip.label}</h3>
                            <p className="text-sm text-gray-500 font-mono mt-2 tracking-widest">{formatTime(activeClip.start)} — {formatTime(activeClip.end)}</p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <button 
                              onClick={() => handleDownload(activeClip)}
                              disabled={activeClip.isRecording}
                              className="px-10 py-4 bg-white text-black hover:bg-gray-200 disabled:opacity-50 font-black uppercase tracking-widest transition-all flex items-center gap-3"
                            >
                              {activeClip.isRecording ? <Loader2 className="animate-spin" size={20} /> : <Download size={20} />}
                              Export Clip
                            </button>
                            <button 
                              onClick={() => saveClipToAccount(activeClip)}
                              className="px-10 py-3 bg-blue-600 text-white hover:bg-blue-700 font-black uppercase tracking-widest transition-all flex items-center gap-3 text-xs"
                            >
                              <Sparkles size={16} />
                              Save to Account
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b border-white/10 pb-6">
                        <h2 className="font-black uppercase tracking-tighter text-lg italic">Timeline</h2>
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={() => {
                              if (selectedClipIds.size === clips.length) setSelectedClipIds(new Set());
                              else setSelectedClipIds(new Set(clips.map(c => c.id)));
                            }}
                            className="text-[10px] uppercase tracking-widest font-black text-gray-500 hover:text-white transition-colors"
                          >
                            {selectedClipIds.size === clips.length ? 'Deselect All' : 'Select All'}
                          </button>
                          <span className="text-xs bg-white/10 px-3 py-1 rounded-full font-bold">{clips.length} Events</span>
                        </div>
                      </div>
                      
                      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-4 custom-scrollbar">
                        {clips.map(clip => (
                          <div 
                            key={clip.id}
                            onClick={() => setActiveClip(clip)}
                            className={`p-4 border transition-all cursor-pointer flex gap-4 group ${
                              activeClip?.id === clip.id ? 'bg-white/10 border-white/40' : 'bg-white/[0.02] border-white/5 hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center">
                              <input 
                                type="checkbox" 
                                checked={selectedClipIds.has(clip.id)}
                                onChange={(e) => toggleClipSelection(clip.id, e as any)}
                                className="w-5 h-5 accent-white cursor-pointer"
                              />
                            </div>
                            <div className="flex flex-col justify-center">
                              <h4 className="font-black text-sm uppercase tracking-tight group-hover:text-white transition-colors">{clip.label}</h4>
                              <p className="text-[10px] text-gray-500 font-mono mt-1 tracking-widest">{formatTime(clip.start)}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 pl-4 border-l-2 border-yellow-500 mb-4 bg-yellow-500/5 py-3">
                        <AlertCircle size={14} className="text-yellow-500" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-yellow-500">
                          Edynix AI is not always accurate .
                        </p>
                      </div>

                      <button 
                        onClick={handleJoinClips}
                        disabled={selectedClipIds.size === 0 || appState === 'joining'}
                        className="w-full py-5 bg-white text-black font-black uppercase tracking-widest hover:bg-gray-200 disabled:opacity-30 transition-all flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(255,255,255,0.1)]"
                      >
                        {appState === 'joining' ? (
                          <><Loader2 className="animate-spin" size={20} /> Creating Montage...</>
                        ) : (
                          <><Scissors size={20} /> Join Selected ({selectedClipIds.size})</>
                        )}
                      </button>

                      <button 
                        onClick={() => setAppState('idle')}
                        className="w-full py-3 border border-white/10 text-[10px] text-gray-500 hover:text-white hover:border-white/30 transition-colors font-black uppercase tracking-[0.3em]"
                      >
                        New Upload
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </ErrorBoundary>
  );
}

function NavButton({ label, active, onClick }: { label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`text-sm font-semibold uppercase tracking-widest transition-all relative py-2 group ${
        active ? 'text-white' : 'text-gray-400 hover:text-white'
      }`}
    >
      {label}
      <span className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${active ? 'w-full' : 'w-0 group-hover:w-full'}`} />
    </button>
  );
}

function ToolCard({ icon, title, desc, onClick }: { icon: React.ReactNode, title: string, desc: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="px-6 py-3 bg-white/[0.03] border border-white/5 hover:border-white/20 transition-all text-left flex items-center gap-4 group"
    >
      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-all">
        {icon}
      </div>
      <div className="hidden sm:block">
        <h4 className="font-black text-[10px] uppercase tracking-widest">{title}</h4>
        <p className="text-[8px] text-gray-600 uppercase tracking-widest mt-0.5 font-bold">{desc}</p>
      </div>
    </button>
  );
}

