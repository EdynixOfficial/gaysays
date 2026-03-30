import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Loader2, Download, ArrowLeft, Send, Zap } from 'lucide-react';

type ToolType = 'text-to-image' | 'thumbnail-maker' | null;

export default function ExtraToolsApp() {
  const [activeTool, setActiveTool] = useState<ToolType>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    const handleOpenTool = (e: any) => {
      setActiveTool(e.detail);
      resetTool();
    };
    window.addEventListener('open-extra-tool', handleOpenTool);
    return () => window.removeEventListener('open-extra-tool', handleOpenTool);
  }, []);

  const resetTool = () => {
    setPrompt('');
    setResultImage(null);
    setError(null);
    setLoading(false);
  };

  const handleSelectKey = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const getAI = () => {
    // For high-quality models and video, we must use the platform-provided API key
    // The platform injects the key into process.env.API_KEY
    const apiKey = process.env.API_KEY || (window as any).process?.env?.API_KEY || (import.meta as any).env.VITE_API_KEY || process.env.GEMINI_API_KEY || (window as any).process?.env?.GEMINI_API_KEY || (import.meta as any).env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Neural Link Error: API key not detected. Please use the "Select API Key" button above.');
    return new GoogleGenAI({ apiKey });
  };

  const handleApiError = (err: any, type: string) => {
    const errMsg = (err.message || '').toLowerCase();
    const errorStr = JSON.stringify(err).toLowerCase();
    
    const isQuotaError = 
      err.status === 429 || 
      err.code === 429 || 
      err.status === 'RESOURCE_EXHAUSTED' ||
      errorStr.includes('429') || 
      errorStr.includes('resource_exhausted') || 
      errMsg.includes('quota') ||
      errMsg.includes('rate limit');

    if (isQuotaError) {
      setError(`Rate limit exceeded for free tier. Please wait a minute and try again, or click "Set API Key" to use your own Google Cloud API key for unlimited access.`);
    } else if (errMsg.includes('requested entity was not found') || errMsg.includes('api key not valid') || errMsg.includes('not found')) {
      console.error(`API Error (${type}):`, err);
      setHasApiKey(false);
      setError('Your API key is invalid or not found. Please click "Select API Key" and choose a paid Google Cloud project key.');
    } else {
      console.error(`API Error (${type}):`, err);
      setError(err.message || `Failed to generate ${type}`);
    }
  };

  const handleTextToImage = async () => {
    if (!prompt) return;
    setLoading(true);
    setError(null);
    setResultImage(null);
    
    const triggerPollinations = () => {
      const seed = Math.floor(Math.random() * 1000000);
      const imageUrl = `https://pollinations.ai/p/${encodeURIComponent(prompt)}?width=1024&height=1024&seed=${seed}&nologo=true&model=flux`;
      setResultImage(imageUrl);
      // We'll let the <img> tag's onLoad handle the loading state
    };

    try {
      const apiKey = process.env.API_KEY || (window as any).process?.env?.API_KEY || (import.meta as any).env.VITE_API_KEY || process.env.GEMINI_API_KEY || (window as any).process?.env?.GEMINI_API_KEY || (import.meta as any).env.VITE_GEMINI_API_KEY;
      
      if (apiKey && apiKey !== 'undefined' && apiKey !== '') {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { imageConfig: { aspectRatio: "1:1" } }
          });

          let foundImage = false;
          if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                setResultImage(`data:image/png;base64,${part.inlineData.data}`);
                foundImage = true;
                setLoading(false);
                break;
              }
            }
          }
          if (!foundImage) triggerPollinations();
        } catch (geminiErr) {
          console.warn("Gemini failed, falling back:", geminiErr);
          triggerPollinations();
        }
      } else {
        triggerPollinations();
      }
    } catch (err: any) {
      console.error("Image Gen Error:", err);
      triggerPollinations();
    }
  };

  const handleThumbnailMaker = async () => {
    if (!prompt) return;
    setLoading(true);
    setError(null);
    setResultImage(null);
    
    const enhancedPrompt = `Professional high-quality YouTube thumbnail for: ${prompt}. Vibrant colors, bold readable text, high contrast, cinematic composition, 4k, masterpiece`;

    const triggerPollinations = () => {
      const seed = Math.floor(Math.random() * 1000000);
      const imageUrl = `https://pollinations.ai/p/${encodeURIComponent(enhancedPrompt)}?width=1280&height=720&seed=${seed}&nologo=true&model=flux`;
      setResultImage(imageUrl);
    };

    try {
      const apiKey = process.env.API_KEY || (window as any).process?.env?.API_KEY || (import.meta as any).env.VITE_API_KEY || process.env.GEMINI_API_KEY || (window as any).process?.env?.GEMINI_API_KEY || (import.meta as any).env.VITE_GEMINI_API_KEY;
      
      if (apiKey && apiKey !== 'undefined' && apiKey !== '') {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: enhancedPrompt }] },
            config: { imageConfig: { aspectRatio: "16:9" } }
          });

          let foundImage = false;
          if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                setResultImage(`data:image/png;base64,${part.inlineData.data}`);
                foundImage = true;
                setLoading(false);
                break;
              }
            }
          }
          if (!foundImage) triggerPollinations();
        } catch (geminiErr) {
          console.warn("Gemini failed, falling back:", geminiErr);
          triggerPollinations();
        }
      } else {
        triggerPollinations();
      }
    } catch (err: any) {
      console.error("Thumbnail Gen Error:", err);
      triggerPollinations();
    }
  };

  if (!activeTool) return null;

  return (
    <div className="min-h-screen bg-black/40 backdrop-blur-sm text-white p-6 flex flex-col items-center font-sans">
      <header className="w-full max-w-6xl flex items-center justify-between mb-12 py-6 border-b border-white/10">
        <button 
          onClick={() => {
            setActiveTool(null);
            (window as any).showMoreTools();
          }}
          className="flex items-center gap-3 text-gray-400 hover:text-white transition-all uppercase tracking-widest font-bold text-xs group"
        >
          <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center group-hover:border-white/40 transition-all">
            <ArrowLeft className="w-4 h-4" />
          </div>
          Back to Tools
        </button>
        <h1 className="text-3xl font-black uppercase tracking-widest italic drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
          {activeTool.replace(/-/g, ' ')}
        </h1>
        <div className="w-32 flex justify-end">
          <button 
            onClick={handleSelectKey}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-all ${
              hasApiKey 
                ? 'border-green-500/50 text-green-400 bg-green-500/10' 
                : 'border-white/20 text-white hover:bg-white/10'
            }`}
          >
            {hasApiKey ? 'Key Active' : 'Set API Key'}
          </button>
        </div>
      </header>

      <main className="w-full max-w-3xl bg-white/[0.02] backdrop-blur-xl border border-white/10 p-10 space-y-10 shadow-2xl">
            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-widest text-gray-400">
                Describe what you want to create
              </label>
              
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A futuristic cyberpunk city at night with neon lights..."
                className="w-full bg-black border border-white/20 p-4 outline-none focus:border-white transition-colors min-h-[100px] resize-none"
              />
            </div>

            <button 
              onClick={() => {
                if (activeTool === 'text-to-image') handleTextToImage();
                if (activeTool === 'thumbnail-maker') handleThumbnailMaker();
              }}
              disabled={loading}
              className="w-full py-4 bg-white text-black font-bold uppercase tracking-widest hover:bg-gray-200 transition-all hover:scale-[1.02] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
              ) : (
                <><Send className="w-5 h-5" /> Generate</>
              )}
            </button>

            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/50 text-red-500 text-sm font-bold uppercase tracking-widest">
                {error}
              </div>
            )}

            {resultImage && (
              <div className="space-y-4 pt-8 border-t border-white/10">
                <h3 className="text-sm font-bold uppercase tracking-widest">Generated Result</h3>
                <div className="relative group">
                  <img 
                    src={resultImage} 
                    alt="Result" 
                    className="w-full border border-white/20" 
                    referrerPolicy="no-referrer"
                    onLoad={() => setLoading(false)}
                    onError={() => {
                      setError("Quantum Link Interrupted: Failed to render image. Please try again.");
                      setLoading(false);
                    }}
                  />
                  <a 
                    href={resultImage} 
                    download="edynix-result.png"
                    className="absolute top-4 right-4 p-2 bg-black/80 border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
              </div>
            )}
      </main>
    </div>
  );
}
