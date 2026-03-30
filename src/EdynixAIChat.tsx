import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Terminal, Sparkles, Video, Layout, Loader2, Zap, Maximize2, Minimize2, Copy, Check, Search, PenTool, X, Cpu, ShieldCheck, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { neuralEngine } from './lib/neuralEngine';

type Message = {
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  mode?: string;
  groundingMetadata?: any;
  attachments?: { name: string; type: string; data: string }[];
  systemStatus?: {
    load: number;
    sync: string;
    core: string;
    throughput: string;
  };
};

export default function EdynixAIChat() {
  const [messages, setMessages] = useState<Message[]>([
    { 
      role: 'model', 
      content: "### Edynix Neural Engine v7.1 🚀\n\nNeural Link Established. I am an elite AI optimized for software engineering, video architecture, and gaming strategy. 🎮\n\n**System Status:** Online. All nodes operational. ⚡\n\nHow can I help you today?", 
      timestamp: Date.now(),
      systemStatus: { load: 1, sync: "SYNCHRONIZED", core: "STABLE", throughput: "1642.10 TB/s" }
    }
  ]);
  const [input, setInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [mode, setMode] = useState<'chat' | 'scan' | 'canvas' | 'code' | 'fast'>('chat');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; type: string; data: string }[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Data = (event.target?.result as string).split(',')[1];
        setAttachments(prev => [...prev, {
          name: file.name,
          type: file.type,
          data: base64Data
        }]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && attachments.length === 0) || isChatting) return;

    const userMsg: Message = { 
      role: 'user', 
      content: input, 
      timestamp: Date.now(), 
      mode,
      attachments: attachments.length > 0 ? [...attachments] : undefined
    };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    
    setInput('');
    setAttachments([]);
    setIsChatting(true);

    try {
      // Use the self-coded Neural Engine with multimodal and history support
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await neuralEngine.process(currentInput, history, userMsg.attachments);
      
      setMessages(prev => [...prev, { 
        role: 'model', 
        content: response.content, 
        timestamp: Date.now(),
        mode: response.mode,
        systemStatus: response.systemStatus
      }]);
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', content: `Neural Link Error: ${error.message}`, timestamp: Date.now() }]);
    } finally {
      setIsChatting(false);
    }
  };

  return (
    <div className={`w-full h-full bg-black text-white flex flex-col font-sans transition-all duration-500 ${isFullscreen ? 'fixed inset-0 z-[9999]' : ''}`}>
      {/* Header */}
      <div className="px-[60px] py-5 border-b border-white/10 flex items-center justify-between bg-black/80 backdrop-blur-2xl z-50">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => (window as any).showHome()}
            className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all group"
          >
            <X size={20} className="group-hover:rotate-90 transition-transform" />
          </button>
          <div className="w-14 h-14 rounded-none border border-white/20 bg-white/5 text-white flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.1)]">
            <Zap size={32} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-widest italic">EdynixAI <span className="text-white/20">v7.1</span></h1>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <p className="text-gray-500 text-[10px] uppercase tracking-[0.4em] font-bold">Zenith-Hybrid Core Active</p>
            </div>
          </div>
        </div>
        
        <div className="flex gap-4 items-center">
          <div className="flex bg-white/5 border border-white/10 p-1">
            <ModeButton active={mode === 'chat'} icon={<Bot size={14} />} label="Chat" onClick={() => setMode('chat')} />
            <ModeButton active={mode === 'scan'} icon={<Activity size={14} />} label="Neural Scan" onClick={() => setMode('scan')} />
            <ModeButton active={mode === 'code'} icon={<Terminal size={14} />} label="Code" onClick={() => setMode('code')} />
            <ModeButton active={mode === 'fast'} icon={<Zap size={14} />} label="Fast" onClick={() => setMode('fast')} />
            <ModeButton active={mode === 'canvas'} icon={<PenTool size={14} />} label="Canvas" onClick={() => setMode('canvas')} />
          </div>

          <button 
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-3 bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
        </div>
      </div>

      <div className="flex-grow flex overflow-hidden">
        {/* Messages */}
        <div className={`flex-grow overflow-y-auto p-8 space-y-12 custom-scrollbar bg-[#050505] transition-all duration-500 ${mode === 'canvas' ? 'w-1/2 border-r border-white/10' : 'w-full'}`}>
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-8 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-12 h-12 rounded-2xl flex-shrink-0 flex items-center justify-center ${msg.role === 'user' ? 'bg-white text-black' : 'bg-white/5 border border-white/10'}`}>
                  {msg.role === 'user' ? <User size={24} /> : <Bot size={24} />}
                </div>
                <div className={`max-w-[80%] p-8 text-base leading-relaxed tracking-wide ${
                  msg.role === 'user' ? 'bg-white/5 border border-white/10' : 'bg-black/60 border border-white/5 shadow-2xl'
                }`}>
                  <div className="markdown-body">
                    <Markdown 
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({ node, inline, className, children, ...props }: any) {
                          const match = /language-(\w+)/.exec(className || '');
                          const codeId = `code-${i}-${Math.random()}`;
                          const codeString = String(children).replace(/\n$/, '');
                          
                          return !inline ? (
                            <div className="relative group/code my-6">
                              <div className="absolute top-4 right-4 z-10 flex gap-2">
                                <button 
                                  onClick={() => copyToClipboard(codeString, codeId)}
                                  className="p-2 bg-white/10 border border-white/20 hover:bg-white/20 transition-all backdrop-blur-md"
                                >
                                  {copiedId === codeId ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                                </button>
                               </div>
                              <pre className="font-mono bg-black/80 p-6 overflow-x-auto border border-white/10 text-sm">
                                <code className={className} {...props}>
                                  {children}
                                </code>
                              </pre>
                            </div>
                          ) : (
                            <code className="bg-white/10 px-1.5 py-0.5 rounded font-mono text-sm" {...props}>
                              {children}
                            </code>
                          );
                        },
                        img({ node, ...props }: any) {
                          return <img className="w-full border border-white/10 my-6 shadow-2xl" referrerPolicy="no-referrer" {...props} />;
                        }
                      }}
                    >
                      {msg.content}
                    </Markdown>
                  </div>

                  {msg.systemStatus && (
                    <div className="mt-6 pt-4 border-t border-white/5 flex flex-wrap gap-6 items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-white rounded-full opacity-50" />
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">Load: {msg.systemStatus.load}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-white rounded-full opacity-50" />
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">Sync: {msg.systemStatus.sync}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-white rounded-full opacity-50" />
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">Core: {msg.systemStatus.core}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-white rounded-full opacity-50" />
                        <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">Throughput: {msg.systemStatus.throughput}</span>
                      </div>
                    </div>
                  )}

                  {/* Grounding Sources */}
                  {msg.groundingMetadata?.groundingChunks && msg.groundingMetadata.groundingChunks.length > 0 && (
                    <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] font-black text-white/40">
                        <Search size={12} />
                        Sources Verified
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {msg.groundingMetadata.groundingChunks.map((chunk: any, idx: number) => (
                          chunk.web && (
                            <a 
                              key={idx}
                              href={chunk.web.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 bg-white/5 border border-white/10 text-[10px] text-gray-400 hover:text-white hover:border-white/30 transition-all flex items-center gap-2"
                            >
                              <div className="w-1 h-1 bg-white/40 rounded-full" />
                              {chunk.web.title || 'Source'}
                            </a>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isChatting && (
            <div className="flex gap-8">
              <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Bot size={24} />
              </div>
              <div className="bg-black/60 border border-white/5 p-8 flex gap-3 items-center">
                <Loader2 size={20} className="animate-spin text-white/40" />
                <span className="text-xs uppercase tracking-[0.3em] font-black text-white/40">Synthesizing Response...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Canvas Pane */}
        {mode === 'canvas' && (
          <div className="w-full bg-black overflow-y-auto p-12 custom-scrollbar relative">
            <div className="max-w-3xl mx-auto space-y-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-6">
                <h2 className="text-2xl font-black uppercase tracking-widest italic">Canvas View</h2>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Live Document</span>
                </div>
              </div>
              
              <div className="prose prose-invert max-w-none">
                <Markdown remarkPlugins={[remarkGfm]}>
                  {messages[messages.length - 1]?.role === 'model' ? messages[messages.length - 1].content : 'Select or generate a document to view it here.'}
                </Markdown>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-8 bg-black border-t border-white/10">
        <div className="max-w-5xl mx-auto relative group">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-4 mb-6">
              {attachments.map((att, idx) => (
                <div key={idx} className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 group">
                  <span className="text-[10px] uppercase tracking-widest text-white/60 truncate max-w-[200px]">{att.name}</span>
                  <button 
                    onClick={() => removeAttachment(idx)}
                    className="text-white/20 hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="absolute -inset-1 bg-gradient-to-r from-white/0 via-white/20 to-white/0 rounded-none opacity-0 group-focus-within:opacity-100 transition-opacity" />
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
            placeholder={mode === 'scan' ? "Initiate neural scan... Edynix will analyze the data." : "Command the AI... (e.g. 'Valorant Tips')"}
            className="relative w-full bg-black border border-white/10 p-8 pr-40 focus:border-white/40 outline-none transition-all resize-none h-32 text-lg font-medium"
          />
          <div className="absolute right-8 bottom-8 flex items-center gap-4">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              multiple
              accept="image/*,application/pdf,text/*"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-4 bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-white/40 hover:text-white"
              title="Upload Intelligence Data"
            >
              <PenTool size={24} />
            </button>
            <button 
              onClick={handleSendMessage}
              disabled={(!input.trim() && attachments.length === 0) || isChatting}
              className="p-4 bg-white text-black hover:bg-gray-200 disabled:opacity-30 transition-all shadow-[0_0_30px_rgba(255,255,255,0.3)]"
            >
              {isChatting ? <Loader2 size={28} className="animate-spin" /> : <Send size={28} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModeButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-2 flex items-center gap-2 transition-all text-[10px] font-black uppercase tracking-widest ${
        active ? 'bg-white text-black' : 'text-gray-500 hover:text-white'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function ToolButton({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="px-6 py-3 bg-white/[0.03] border border-white/5 hover:border-white/20 transition-all flex items-center gap-3 group"
    >
      <div className="text-gray-500 group-hover:text-white transition-colors">
        {icon}
      </div>
      <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 group-hover:text-white transition-colors">{label}</span>
    </button>
  );
}
