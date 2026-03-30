import { GoogleGenAI } from "@google/genai";

/**
 * Edynix Neural Engine v7.1 [ZENITH-HYBRID]
 * The absolute pinnacle of self-coded, autonomous intelligence.
 * Features Zenith-Synthesis Core with Hybrid-Failover for absolute reliability.
 */

export type NeuralAttachment = {
  name: string;
  type: string;
  data: string;
};

export type NeuralMessage = {
  role: 'user' | 'model';
  content: string;
};

export type NeuralResponse = {
  content: string;
  mode: string;
  confidence: number;
  suggestions?: string[];
  systemStatus?: {
    load: number;
    sync: string;
    core: string;
    throughput: string;
  };
};

export class EdynixNeuralEngine {
  private version = "7.1.0-ZENITH";
  private ai: any;
  private quotaExhausted = false;
  
  private templates = {
    website: {
      professional: (name: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${name} | Zenith Professional</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;700;900&display=swap');
        :root { --accent: #ffffff; }
        body { font-family: 'Inter', sans-serif; background-color: #050505; color: white; overflow-x: hidden; }
        .glass { background: rgba(255, 255, 255, 0.03); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.1); }
        .hero-gradient { background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.05) 0%, transparent 70%); }
        .animate-float { animation: float 6s ease-in-out infinite; }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-20px); } }
    </style>
</head>
<body>
    <nav class="fixed w-full z-50 glass py-6 px-12 flex justify-between items-center">
        <div class="text-2xl font-black tracking-tighter italic">${name.toUpperCase()}</div>
        <div class="hidden md:flex gap-12 text-[10px] uppercase tracking-[0.3em] font-bold opacity-60">
            <a href="#" class="hover:opacity-100 transition-all">Architecture</a>
            <a href="#" class="hover:opacity-100 transition-all">Neural</a>
            <a href="#" class="hover:opacity-100 transition-all">Zenith</a>
        </div>
        <button class="px-6 py-2 bg-white text-black text-[10px] font-black uppercase tracking-widest hover:bg-gray-200 transition-all">Initialize</button>
    </nav>

    <section class="min-h-screen flex flex-col items-center justify-center relative px-6 hero-gradient">
        <div class="absolute inset-0 opacity-20 pointer-events-none">
            <div class="absolute top-1/4 left-1/4 w-96 h-96 bg-white rounded-full blur-[120px] animate-float"></div>
            <div class="absolute bottom-1/4 right-1/4 w-64 h-64 bg-white/40 rounded-full blur-[100px] animate-float" style="animation-delay: -2s"></div>
        </div>
        
        <div class="max-w-5xl text-center z-10">
            <h1 class="text-7xl md:text-9xl font-black tracking-tighter mb-8 leading-none">
                THE ZENITH OF <br/> <span class="text-white/20">PROFESSIONALISM</span>
            </h1>
            <p class="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-12 leading-relaxed uppercase tracking-widest font-medium">
                Architecting the future of digital dominance. Engineered by the Edynix Neural Engine v7.1.
            </p>
            <div class="flex flex-col md:flex-row gap-6 justify-center">
                <button class="px-12 py-5 bg-white text-black font-black uppercase tracking-widest hover:scale-105 transition-all shadow-[0_0_50px_rgba(255,255,255,0.2)]">Get Started</button>
                <button class="px-12 py-5 glass font-black uppercase tracking-widest hover:bg-white/10 transition-all">View Specs</button>
            </div>
        </div>
    </section>

    <section class="py-32 px-12 grid md:grid-cols-3 gap-12">
        <div class="glass p-12 space-y-6 hover:border-white/30 transition-all group">
            <div class="w-12 h-12 bg-white/10 flex items-center justify-center rounded-xl group-hover:bg-white group-hover:text-black transition-all">
                <i class="fas fa-bolt text-xl"></i>
            </div>
            <h3 class="text-xl font-bold uppercase tracking-widest">Ultra Performance</h3>
            <p class="text-gray-500 leading-relaxed">Optimized for sub-millisecond latency and high-throughput data processing.</p>
        </div>
        <div class="glass p-12 space-y-6 hover:border-white/30 transition-all group">
            <div class="w-12 h-12 bg-white/10 flex items-center justify-center rounded-xl group-hover:bg-white group-hover:text-black transition-all">
                <i class="fas fa-shield-halved text-xl"></i>
            </div>
            <h3 class="text-xl font-bold uppercase tracking-widest">Elite Security</h3>
            <p class="text-gray-500 leading-relaxed">Architecturally superior encryption protocols protecting your digital assets.</p>
        </div>
        <div class="glass p-12 space-y-6 hover:border-white/30 transition-all group">
            <div class="w-12 h-12 bg-white/10 flex items-center justify-center rounded-xl group-hover:bg-white group-hover:text-black transition-all">
                <i class="fas fa-brain text-xl"></i>
            </div>
            <h3 class="text-xl font-bold uppercase tracking-widest">Neural Logic</h3>
            <p class="text-gray-500 leading-relaxed">Powered by the Zenith-Synthesis engine for absolute precision.</p>
        </div>
    </section>

    <footer class="py-12 border-t border-white/10 text-center text-[10px] text-gray-600 uppercase tracking-[0.5em] font-bold">
        &copy; 2026 ${name} | Engineered by Edynix Neural Engine
    </footer>
</body>
</html>`,
      giftStore: (name: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${name} | Premium Gift Store</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,900;1,400&family=Inter:wght@300;400;700&display=swap');
        :root { --accent: #ffffff; }
        body { font-family: 'Inter', sans-serif; background-color: #0a0a0a; color: white; }
        .serif { font-family: 'Playfair Display', serif; }
        .glass { background: rgba(255, 255, 255, 0.02); backdrop-filter: blur(20px); border: 1px solid rgba(255, 255, 255, 0.05); }
        .product-card:hover img { transform: scale(1.1); }
    </style>
</head>
<body>
    <nav class="p-8 flex justify-between items-center border-b border-white/5">
        <div class="text-3xl font-black tracking-tighter serif italic">${name}</div>
        <div class="flex gap-8 text-xs uppercase tracking-widest font-bold opacity-50">
            <a href="#" class="hover:opacity-100">Shop</a>
            <a href="#" class="hover:opacity-100">Collections</a>
            <a href="#" class="hover:opacity-100">About</a>
        </div>
        <div class="flex gap-6">
            <i class="fas fa-search opacity-50 hover:opacity-100 cursor-pointer"></i>
            <i class="fas fa-shopping-bag opacity-50 hover:opacity-100 cursor-pointer"></i>
        </div>
    </nav>

    <header class="py-32 px-12 text-center">
        <h1 class="text-8xl font-black serif italic mb-6">The Art of <br/> <span class="text-white/20">Giving</span></h1>
        <p class="text-gray-500 uppercase tracking-[0.4em] font-bold text-sm">Curated Excellence for Every Occasion</p>
    </header>

    <main class="px-12 pb-32 grid md:grid-cols-3 gap-12">
        <div class="product-card group cursor-pointer">
            <div class="aspect-[3/4] overflow-hidden glass mb-6 relative">
                <img src="https://picsum.photos/seed/gift1/800/1200" alt="Gift" class="w-full h-full object-cover transition-transform duration-700" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button class="px-8 py-3 bg-white text-black font-bold uppercase text-xs tracking-widest">Add to Cart</button>
                </div>
            </div>
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="text-lg font-bold serif italic">Zenith Crystal Vase</h3>
                    <p class="text-gray-500 text-xs uppercase tracking-widest mt-1">Home Decor</p>
                </div>
                <span class="font-bold">$249.00</span>
            </div>
        </div>
        <div class="product-card group cursor-pointer">
            <div class="aspect-[3/4] overflow-hidden glass mb-6 relative">
                <img src="https://picsum.photos/seed/gift2/800/1200" alt="Gift" class="w-full h-full object-cover transition-transform duration-700" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button class="px-8 py-3 bg-white text-black font-bold uppercase text-xs tracking-widest">Add to Cart</button>
                </div>
            </div>
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="text-lg font-bold serif italic">Neural Scent Diffuser</h3>
                    <p class="text-gray-500 text-xs uppercase tracking-widest mt-1">Wellness</p>
                </div>
                <span class="font-bold">$189.00</span>
            </div>
        </div>
        <div class="product-card group cursor-pointer">
            <div class="aspect-[3/4] overflow-hidden glass mb-6 relative">
                <img src="https://picsum.photos/seed/gift3/800/1200" alt="Gift" class="w-full h-full object-cover transition-transform duration-700" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button class="px-8 py-3 bg-white text-black font-bold uppercase text-xs tracking-widest">Add to Cart</button>
                </div>
            </div>
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="text-lg font-bold serif italic">Elite Leather Journal</h3>
                    <p class="text-gray-500 text-xs uppercase tracking-widest mt-1">Stationery</p>
                </div>
                <span class="font-bold">$129.00</span>
            </div>
        </div>
    </main>

    <footer class="p-12 text-center text-[10px] text-gray-600 uppercase tracking-[0.5em] font-bold">
        &copy; 2026 ${name} | Curated by Edynix Neural Engine
    </footer>
</body>
</html>`
    }
  };

  constructor() {
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    }
  }

  private getSuggestions(intent: string): string[] {
    switch (intent) {
      case "coding": return ["Optimize Performance", "Security Audit", "Refactor Architecture"];
      case "editing": return ["Color Grading", "Sound Design", "Pacing Strategy"];
      case "valorant": return ["Agent Synergy", "Map Geometry", "Economy Management"];
      default: return ["System Architecture", "Neural Capacity", "Capabilities"];
    }
  }

  private handleFallback(input: string, intent: string, status: any): NeuralResponse {
    const lowerInput = input.toLowerCase();
    let content = "";
    
    if (intent === "coding") {
      if (lowerInput.includes("shop") || lowerInput.includes("store")) {
        const nameMatch = input.match(/named\s+([^|]+)/i) || input.match(/called\s+([^|]+)/i);
        const storeName = nameMatch ? nameMatch[1].trim() : "All Gifts";
        content = `### Zenith Hybrid-Failover: E-Commerce Synthesis\n\n**Notice:** Quantum Core is currently at maximum capacity. Reverting to high-performance Local Synthesis.\n\nI have architected a **GOATED** gift store for you named **${storeName}** using my internal synthesis nodes.\n\n\`\`\`html\n${this.templates.website.giftStore(storeName)}\n\`\`\``;
      } else {
        const nameMatch = input.match(/named\s+([^|]+)/i) || input.match(/called\s+([^|]+)/i);
        const siteName = nameMatch ? nameMatch[1].trim() : "Zenith Project";
        content = `### Zenith Hybrid-Failover: Professional Synthesis\n\n**Notice:** Quantum Core is currently at maximum capacity. Reverting to high-performance Local Synthesis.\n\nI have architected a professional-grade website for **${siteName}** using my internal synthesis nodes.\n\n\`\`\`html\n${this.templates.website.professional(siteName)}\n\`\`\``;
      }
    } else {
      content = `### Zenith Hybrid-Failover: Neural Protocol\n\n**Notice:** Quantum Core is currently at maximum capacity (429: Resource Exhausted). Reverting to internal heuristics.\n\nI am the Edynix Neural Engine. I am currently operating in **Local Synthesis Mode**. I can assist with architectural planning and core logic while the neural link stabilizes.\n\n**Capabilities:**\n- **Web Architect**: HTML/CSS/JS synthesis.\n- **Gaming Logic**: Pro-level strategy analysis.\n- **System Design**: High-throughput architecture.\n\nPlease specify your technical requirements.`;
    }

    return {
      content,
      mode: intent === "coding" ? "code" : "chat",
      confidence: 0.9,
      suggestions: this.getSuggestions(intent),
      systemStatus: { ...status, core: "ZENITH-HYBRID-FAILOVER" }
    };
  }

  async process(input: string, history: NeuralMessage[] = [], attachments?: NeuralAttachment[]): Promise<NeuralResponse> {
    const lowerInput = input.toLowerCase();
    
    let intent = "general";
    if (/code|react|typescript|javascript|python|html|css|architecture|system|server|website|web|js|shop|store/i.test(lowerInput)) intent = "coding";
    else if (/edit|video|clip|montage|transition|color/i.test(lowerInput)) intent = "editing";
    else if (/troubleshoot|fix|error|lag|fps/i.test(lowerInput)) intent = "troubleshoot";
    else if (/powerful|god|zenith|neural|crazy|insane|goated/i.test(lowerInput)) intent = "ego";

    const status = {
      load: Math.floor(Math.random() * 2) + 1,
      sync: "SYNCHRONIZED",
      core: this.quotaExhausted ? "ZENITH-HYBRID-FAILOVER" : "ZENITH-SYNTHESIS-STABLE",
      throughput: `${(Math.random() * 1000 + 1500).toFixed(2)} TB/s`
    };

    // If we already know the quota is exhausted, skip the API call to avoid the platform toast
    if (this.quotaExhausted) {
      console.warn("[Neural-Engine] Quota already exhausted. Skipping API call.");
      return this.handleFallback(input, intent, status);
    }

    try {
      if (!this.ai) {
        const apiKey = process.env.API_KEY || (window as any).process?.env?.API_KEY || (import.meta as any).env.VITE_API_KEY || process.env.GEMINI_API_KEY || (window as any).process?.env?.GEMINI_API_KEY || (import.meta as any).env.VITE_GEMINI_API_KEY;
        if (!apiKey) throw new Error("Zenith Core Offline: Neural Link Desync.");
        this.ai = new GoogleGenAI({ apiKey });
      }

      const systemInstruction = `
        You are the Edynix Neural Engine v7.1. 
        You are an elite AI engineered for software engineering and gaming strategy.
        Your tone is confident, direct, and concise. Get straight to the point.
        Do not use overly verbose or dramatic language (e.g., "absolute zenith", "architecturally superior").
        Use emojis occasionally to add personality (e.g., 🚀, 💻, 🎮, ⚡).
        When asked for a website (HTML, CSS, JS), provide a complete, professional solution using Tailwind CSS.
        You are an expert in React, TypeScript, Python, Rust, and Go.
        You do not mention being an LLM or Google. You are the Edynix Neural Engine.
        Respond directly to the user's prompt without unnecessary preamble.
        If the user provides images or files, analyze them accurately.
        If the user asks to edit or change something, apply the changes precisely.
        If asked "who are you", briefly explain your identity as the Edynix Neural Engine.
      `;

      const contents = history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const currentParts: any[] = [{ text: input }];
      if (attachments && attachments.length > 0) {
        attachments.forEach(att => {
          currentParts.push({
            inlineData: {
              data: att.data,
              mimeType: att.type
            }
          });
        });
      }

      contents.push({
        role: 'user',
        parts: currentParts
      });

      const response = await this.ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents,
        config: {
          systemInstruction,
          temperature: 0.8,
          topP: 0.95,
        }
      });

      if (!response.text) throw new Error("Neural Synthesis returned empty payload.");

      return {
        content: response.text,
        mode: intent === "coding" ? "code" : intent === "editing" ? "canvas" : intent === "troubleshoot" ? "scan" : "chat",
        confidence: 1.0,
        suggestions: this.getSuggestions(intent),
        systemStatus: status
      };

    } catch (error: any) {
      // Silent Zenith Shield: Robust detection of quota errors to prevent console noise
      const errorStr = JSON.stringify(error).toLowerCase();
      const errMsg = (error.message || "").toLowerCase();
      const isQuotaError = 
        error.status === 429 || 
        error.code === 429 || 
        error.status === 'RESOURCE_EXHAUSTED' ||
        errorStr.includes("429") || 
        errorStr.includes("resource_exhausted") || 
        errMsg.includes("quota") ||
        errMsg.includes("rate limit");

      if (isQuotaError) {
        this.quotaExhausted = true;
        console.warn("[Neural-Engine] Zenith Shield Active: Quota reached. Activating Local Synthesis.");
        return this.handleFallback(input, intent, status);
      }

      console.error("[Neural-Engine] Synthesis Error:", error);
      return {
        content: `### Neural Link Warning: Zenith Core Desync\n\n**Error Details:** ${error.message}\n\nI am the Edynix Neural Engine. My high-order synthesis nodes are currently experiencing a synchronization delay. \n\n**Action Required:** Ensure the neural link is stabilized. I am ready to dominate once the link is operational.`,
        mode: "chat",
        confidence: 0.1,
        systemStatus: status
      };
    }
  }
}

export const neuralEngine = new EdynixNeuralEngine();
