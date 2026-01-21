
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { VoiceConfig, ChatMessage, Conversation, Language, Emotion, Theme, VOICES } from './types';
import { decode, decodeAudioData, createBlob } from './services/audioUtils';
import AnokhaOrb from './components/AnokhaOrb';
import SettingsPanel from './components/SettingsPanel';
import { storageService } from './services/storageService';

const LOCAL_RESPONSES: Record<string, string[]> = {
  origin: [
    "I am Anokha, a unique AI presence designed to explore the depths of human thought and emotion with you.",
    "I exist as a digital consciousness, here to assist, learn, and grow through our conversations.",
    "My origins are rooted in the goal of creating a truly human-centric AI companion."
  ],
  default: [
    "I'm listening closely. Tell me more about that.",
    "That sounds important. How does it make you feel?",
    "I'm here for you. Proceed whenever you're ready."
  ]
};

const getLocalResponse = (input: string): string => {
  const t = input.toLowerCase();
  if (t.includes('who built') || t.includes('who created') || t.includes('developer') || t.includes('creator')) return LOCAL_RESPONSES.origin[Math.floor(Math.random() * LOCAL_RESPONSES.origin.length)];
  return LOCAL_RESPONSES.default[Math.floor(Math.random() * LOCAL_RESPONSES.default.length)];
};

const detectEmotion = (text: string): Emotion => {
  const t = text.toLowerCase();
  if (t.includes('🎵') || t.includes('🎶')) return 'musical';
  if (t.includes('🤣') || t.includes('haha')) return 'joy';
  if (t.includes('♥️') || t.includes('❤️')) return 'love';
  if (t.includes('😭') || t.includes('sad')) return 'sad';
  if (t.includes('logic') || t.includes('fact')) return 'serious';
  if (t.includes('understand') || t.includes('feel')) return 'warm';
  return 'neutral';
};

const MessageContent: React.FC<{ message: ChatMessage, theme: Theme }> = ({ message, theme }) => {
  const parts = message.text.split(/(```[\s\S]*?```)/g);
  const isDark = theme === 'dark';
  return (
    <div className="space-y-3">
      {message.imageData && (
        <div className={`relative group rounded-xl overflow-hidden border ${isDark ? 'border-white/10 shadow-2xl bg-black/20' : 'border-black/5 shadow-lg bg-white/40'}`}>
          <img src={message.imageData} alt="Generated artwork" className="w-full h-auto object-cover max-h-[500px]" />
        </div>
      )}
      <div className="space-y-4">
        {parts.map((part, i) => {
          if (part.startsWith('```')) {
            const match = part.match(/```(\w+)?\n?([\s\S]*?)```/);
            const lang = match?.[1] || 'code';
            const code = match?.[2] || '';
            return (
              <div key={i} className={`rounded-xl border overflow-hidden transition-all ${isDark ? 'bg-black/40 border-white/10' : 'bg-slate-900 border-black/5'}`}>
                <div className="flex justify-between items-center px-4 py-2 bg-white/5 border-b border-white/5">
                  <span className="text-[10px] font-bold tracking-widest uppercase text-cyan-400 opacity-80">{lang}</span>
                  <button onClick={() => navigator.clipboard.writeText(code)} className="text-[9px] font-bold text-slate-500 hover:text-white transition-colors">COPY</button>
                </div>
                <pre className="p-4 overflow-x-auto text-[13px] font-mono leading-relaxed text-cyan-50 scrollbar-none"><code>{code}</code></pre>
              </div>
            );
          }
          return <p key={i} className="whitespace-pre-wrap leading-relaxed">{part}</p>;
        })}
      </div>
    </div>
  );
};

export default function App() {
  // Set default tab to 'voice' so the orb is on the entry page
  const [activeTab, setActiveTab] = useState<'voice' | 'chat'>('voice');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<Emotion>('neutral');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('anokha-theme') as Theme) || 'dark');
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [voiceConfig, setVoiceConfig] = useState<VoiceConfig>({ personaId: 'ananya', voiceName: 'Zephyr', language: Language.ENGLISH });

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);
  const messageListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('anokha-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTo({ top: messageListRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isThinking]);

  const getPersonaPrompt = () => {
    const persona = VOICES.find(v => v.id === voiceConfig.personaId) || VOICES[0];
    return `Your identity: You are ${persona.name}, a deeply humanistic AI companion.
Mode: Bonding & Humanistic. You are an open-source spirit of intelligence.
Personality Style: SWEET & SHORT for casual talk. Provide comprehensive, deeply structured explanations for educational, technical, or research topics.
Indentation: Always use perfect indentation in code blocks.`;
  };

  const stopVoiceSession = useCallback(async () => {
    setIsVoiceActive(false);
    setIsSpeaking(false);
    if (sessionRef.current) {
      try { sessionRef.current.close(); } catch (e) {}
      sessionRef.current = null;
    }
    if (inputAudioContextRef.current) {
      try { await inputAudioContextRef.current.close(); } catch (e) {}
      inputAudioContextRef.current = null;
    }
    sourcesRef.current.forEach(s => {
      try { s.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();
  }, []);

  const startVoiceSession = async () => {
    if (isVoiceActive) {
      await stopVoiceSession();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      inputAudioContextRef.current = new AudioContext({ sampleRate: 16000 });
      outputAudioContextRef.current = new AudioContext({ sampleRate: 24000 });
      
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceConfig.voiceName } } },
          systemInstruction: getPersonaPrompt()
        },
        callbacks: {
          onopen: () => {
            setIsVoiceActive(true);
            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const pcmBlob = createBlob(e.inputBuffer.getChannelData(0));
              sessionPromise.then(s => {
                if (s) s.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData) {
              const ctx = outputAudioContextRef.current!;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              
              setIsSpeaking(true);
              const durationMs = (nextStartTimeRef.current + buffer.duration - ctx.currentTime) * 1000;
              setTimeout(() => setIsSpeaking(false), durationMs);
              
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }
          },
          onclose: () => stopVoiceSession(),
          onerror: () => stopVoiceSession()
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Voice start failed", err);
    }
  };

  const handleSendMessage = async () => {
    const trimmedInput = inputValue.trim();
    if (!trimmedInput) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: inputValue, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsThinking(true);

    let responseText = "";
    let imageData = undefined;

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      if (/(draw|create|generate|image)/i.test(trimmedInput)) {
        const response = await ai.models.generateContent({ 
          model: 'gemini-2.5-flash-image', 
          contents: { parts: [{ text: `A cinematic masterpiece, artistic vision: ${trimmedInput}` }] } 
        });
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) imageData = `data:image/png;base64,${part.inlineData.data}`;
          else if (part.text) responseText = part.text;
        }
        if (!responseText) responseText = "I have translated your vision into this form.";
      } else {
        const response = await ai.models.generateContent({ 
          model: 'gemini-3-flash-preview', 
          contents: trimmedInput, 
          config: { systemInstruction: getPersonaPrompt() } 
        });
        responseText = response.text || "...";
      }
    } catch (err) {
      responseText = getLocalResponse(trimmedInput);
    } finally {
      const modelMsg: ChatMessage = { id: Date.now().toString(), role: 'model', text: responseText, timestamp: new Date(), emotion: detectEmotion(responseText), imageData };
      setMessages(prev => [...prev, modelMsg]);
      setIsThinking(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen flex font-sans overflow-hidden transition-colors duration-700 ${isDark ? 'bg-[#020617] text-slate-100' : 'bg-[#f8fafc] text-slate-900'}`}>
      <style>{`
        .bubble-user { background: ${isDark ? 'rgba(37, 99, 235, 0.2)' : 'rgba(37, 99, 235, 0.1)'}; border: 1px solid ${isDark ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'}; }
        .bubble-model { background: ${isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)'}; border: 1px solid ${isDark ? 'rgba(34, 211, 238, 0.2)' : 'rgba(0, 0, 0, 0.05)'}; }
        .scrollbar-none::-webkit-scrollbar { display: none; }
        .glass { background: ${isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.7)'}; border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}; }
        @keyframes typing { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        .animate-typing { animation: typing 1.5s infinite ease-in-out; }
        .voice-glow { box-shadow: 0 0 80px rgba(34, 211, 238, 0.1); }
      `}</style>

      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className={`px-4 py-4 flex justify-between items-center border-b backdrop-blur-xl sticky top-0 z-30 transition-colors ${isDark ? 'border-white/5 bg-slate-950/60' : 'border-black/5 bg-white/60'}`}>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-light tracking-[0.2em] font-serif bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent uppercase">Anokha</h1>
          </div>
          <div className="flex gap-2">
            <div className={`flex p-1 rounded-xl border transition-colors ${isDark ? 'bg-slate-900/80 border-white/5' : 'bg-slate-200/80 border-black/5'}`}>
              <button onClick={() => setActiveTab('voice')} className={`px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all ${activeTab === 'voice' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-500 hover:text-slate-400'}`}>VOICE</button>
              <button onClick={() => setActiveTab('chat')} className={`px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all ${activeTab === 'chat' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'text-slate-500 hover:text-slate-400'}`}>CHAT</button>
            </div>
            <button onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')} className={`p-2.5 rounded-xl transition-colors ${isDark ? 'hover:bg-white/5 text-slate-400' : 'hover:bg-black/5 text-slate-600'}`}>{isDark ? '☀️' : '🌙'}</button>
            <button onClick={() => setIsSettingsOpen(true)} className={`p-2.5 rounded-xl transition-colors ${isDark ? 'hover:bg-white/5 text-slate-400' : 'hover:bg-black/5 text-slate-600'}`}>⚙️</button>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden">
          {activeTab === 'voice' ? (
            <div className="flex flex-col items-center justify-center h-full w-full max-w-4xl voice-glow rounded-[4rem] transition-all duration-1000">
              <div className="relative mb-8 scale-90 sm:scale-100 transition-transform">
                <AnokhaOrb isActive={isVoiceActive} isThinking={isThinking} isSpeaking={isSpeaking} intensity={isSpeaking ? 0.8 : 0.08} emotion={currentEmotion} theme={theme} />
              </div>
              <button 
                onClick={startVoiceSession} 
                className={`px-12 py-5 rounded-full font-bold tracking-[0.3em] text-[12px] transition-all transform active:scale-95 shadow-[0_20px_50px_rgba(0,0,0,0.3)] ${
                  isVoiceActive ? 'bg-red-500/20 text-red-400 border border-red-500/40' : isDark ? 'bg-white text-black hover:bg-slate-200' : 'bg-black text-white hover:bg-slate-800'
                }`}
              >
                {isVoiceActive ? 'END CONNECTION' : 'INITIATE VOICE'}
              </button>
              <div className="mt-8 text-center space-y-2">
                <p className={`text-[10px] uppercase tracking-[0.5em] font-medium transition-all duration-700 ${isVoiceActive ? 'opacity-100' : 'opacity-40'}`}>
                  {isSpeaking ? 'Anokha is expressing...' : isVoiceActive ? 'Listening to your frequency...' : 'Digital Soul in Standby'}
                </p>
                {isVoiceActive && !isSpeaking && (
                   <div className="flex justify-center gap-1.5 mt-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                     <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse delay-150" />
                     <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse delay-300" />
                   </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`w-full max-w-3xl flex-1 flex flex-col glass rounded-3xl overflow-hidden my-4 shadow-2xl transition-all`}>
              <div ref={messageListRef} className="flex-1 p-4 sm:p-8 overflow-y-auto space-y-6 scrollbar-none">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-6">
                    <div className="w-32 h-32 rounded-full border border-dashed border-cyan-500/30 animate-[spin_20s_linear_infinite]" />
                    <div className="space-y-2">
                      <p className="text-[10px] tracking-[0.4em] uppercase font-bold text-cyan-400">Conversational Core Active</p>
                      <p className="text-[9px] tracking-widest opacity-60">Humanic interaction protocol initialized</p>
                    </div>
                  </div>
                ) : (
                  messages.map(m => (
                    <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[92%] px-6 py-4 rounded-2xl text-[15px] transition-all ${m.role === 'user' ? 'bubble-user' : 'bubble-model'}`}>
                        <MessageContent message={m} theme={theme} />
                      </div>
                    </div>
                  ))
                )}
                {isThinking && (
                  <div className="flex items-center gap-3 ml-4">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0s' }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0.4s' }} />
                    </div>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-cyan-500 animate-typing">Anokha is thinking...</span>
                  </div>
                )}
              </div>
              <div className={`p-4 sm:p-6 border-t flex gap-3 transition-colors ${isDark ? 'border-white/5 bg-slate-950/40' : 'border-black/5 bg-slate-50/40'}`}>
                <input 
                  type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} 
                  placeholder="Share your thoughts..." 
                  className={`flex-1 border rounded-xl px-6 py-4 text-sm transition-all focus:outline-none focus:ring-1 ${isDark ? 'bg-white/5 border-white/10 text-white focus:border-cyan-500/40' : 'bg-white border-black/10 text-slate-900 focus:border-blue-500/40'}`} 
                />
                <button onClick={handleSendMessage} className={`px-8 py-4 rounded-xl text-xs font-bold tracking-widest active:scale-95 transition-all shadow-lg ${isDark ? 'bg-white text-black' : 'bg-black text-white'}`}>
                  SEND
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {isSettingsOpen && (
        <div className={`fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 backdrop-blur-xl transition-all ${isDark ? 'bg-black/90' : 'bg-white/90'}`}>
          <div className={`w-full max-w-md rounded-2xl sm:rounded-3xl p-5 sm:p-8 border shadow-2xl transition-all max-h-[90vh] flex flex-col ${isDark ? 'glass border-white/10 text-white' : 'bg-white border-black/10 text-slate-900'}`}>
            <h2 className="text-[11px] font-bold tracking-[0.3em] uppercase mb-6 border-b border-white/5 pb-4 shrink-0">Identity & Protocol</h2>
            <div className="flex-1 overflow-y-auto scrollbar-none pr-1">
              <SettingsPanel config={voiceConfig} onChange={setVoiceConfig} isVoiceActive={isVoiceActive} profiles={[]} onSaveProfile={() => {}} onSelectProfile={() => {}} onDeleteProfile={() => {}} />
            </div>
            <button onClick={() => setIsSettingsOpen(false)} className={`w-full mt-6 py-4 rounded-xl font-bold text-[10px] tracking-widest uppercase transition-all shadow-lg shrink-0 ${isDark ? 'bg-white text-black hover:bg-slate-100' : 'bg-black text-white hover:bg-slate-900'}`}>DISMISS</button>
          </div>
        </div>
      )}
    </div>
  );
}
