
import React, { useMemo } from 'react';
import { Emotion, Theme } from '../types';

interface AnokhaOrbProps {
  isActive: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  intensity?: number;
  emotion?: Emotion;
  theme?: Theme;
}

const EmotionThemes: Record<Emotion, { primary: string, secondary: string, aura: string, stars: string }> = {
  neutral: { primary: '#22d3ee', secondary: '#0ea5e9', aura: 'rgba(34,211,238,0.4)', stars: '#ffffff' },
  warm: { primary: '#fb7185', secondary: '#d946ef', aura: 'rgba(225,29,72,0.4)', stars: '#ffe4e6' },
  serious: { primary: '#6366f1', secondary: '#4338ca', aura: 'rgba(67,56,202,0.4)', stars: '#e0e7ff' },
  bright: { primary: '#fbbf24', secondary: '#f59e0b', aura: 'rgba(245,158,11,0.4)', stars: '#fef3c7' },
  calm: { primary: '#10b981', secondary: '#0d9488', aura: 'rgba(16,185,129,0.4)', stars: '#ecfdf5' },
  love: { primary: '#e11d48', secondary: '#be123c', aura: 'rgba(225,29,72,0.5)', stars: '#fff1f2' },
  sad: { primary: '#312e81', secondary: '#1e1b4b', aura: 'rgba(49,46,129,0.5)', stars: '#e0e7ff' },
  joy: { primary: '#f59e0b', secondary: '#d97706', aura: 'rgba(245,158,11,0.5)', stars: '#fff7ed' },
  annoyed: { primary: '#64748b', secondary: '#475569', aura: 'rgba(100,116,139,0.5)', stars: '#f1f5f9' },
  musical: { primary: '#a855f7', secondary: '#ec4899', aura: 'rgba(168,85,247,0.5)', stars: '#f5f3ff' },
};

const AnokhaOrb: React.FC<AnokhaOrbProps> = ({ 
  isActive, 
  isThinking, 
  isSpeaking, 
  intensity = 0, 
  emotion = 'neutral',
  theme = 'dark'
}) => {
  const emotionTheme = EmotionThemes[emotion] || EmotionThemes.neutral;
  
  const stars = useMemo(() => Array.from({ length: 140 }).map((_, i) => ({
    id: i,
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: Math.random() * 1.6 + 0.4,
    delay: Math.random() * 5,
    duration: 1.5 + Math.random() * 3,
  })), []);

  const isDark = theme === 'dark';
  const fluidScale = 1 + (intensity * 0.4);

  return (
    <div className={`relative flex items-center justify-center w-80 h-80 md:w-[500px] md:h-[500px] select-none pointer-events-none transition-all duration-1000 perspective-[1200px]`}>
      
      {/* 1. Outer Atmospheric Halo */}
      <div 
        className={`absolute inset-[-10%] rounded-full transition-all duration-1000 blur-[100px] ${isActive ? 'opacity-30' : 'opacity-5'}`}
        style={{ 
          backgroundColor: emotionTheme.primary, 
          transform: `scale(${isActive ? 1.2 + (intensity * 0.2) : 0.9})`,
          boxShadow: `0 0 150px ${emotionTheme.aura}` 
        }}
      />

      {/* 2. Main Interface Container */}
      <div className={`relative z-20 w-full h-full rounded-full flex items-center justify-center 
        transition-all duration-700 ease-out overflow-hidden animate-float
        ${isDark ? 'bg-black ring-1 ring-white/10' : 'bg-white ring-1 ring-black/5 shadow-2xl'}
        ${isSpeaking ? 'scale-[1.05]' : 'scale-100'}`}
      >
        <div className={`absolute inset-0 ${isDark ? 'bg-[radial-gradient(circle_at_50%_40%,#000c20_0%,#000000_100%)]' : 'bg-[radial-gradient(circle_at_50%_40%,#f0f4f8_0%,#e2e8f0_100%)]'}`} />

        {/* 3. The Fluid Core Morph */}
        <div className={`absolute inset-0 mix-blend-screen transition-opacity duration-1000 ${isActive ? 'opacity-60' : 'opacity-20'}`}>
          <svg className="w-full h-full" viewBox="0 0 100 100">
            <defs>
              <filter id="fluid-blur">
                <feGaussianBlur stdDeviation="4" />
              </filter>
              <linearGradient id={`fluid-grad-${emotion}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style={{ stopColor: emotionTheme.primary, stopOpacity: 1 }} />
                <stop offset="100%" style={{ stopColor: emotionTheme.secondary, stopOpacity: 1 }} />
              </linearGradient>
            </defs>
            <path 
              fill={`url(#fluid-grad-${emotion})`} 
              filter="url(#fluid-blur)"
              className={`transition-all duration-700 ease-in-out ${isSpeaking ? 'animate-breath' : 'animate-morph'}`}
              d="M50,20 Q65,20 80,50 T50,80 T20,50 T50,20"
              style={{ 
                transform: `scale(${fluidScale}) rotate(${intensity * 360}deg)`, 
                transformOrigin: 'center' 
              }}
            />
          </svg>
        </div>

        {/* 4. Active Connection Rings */}
        {isActive && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div 
              className="absolute w-[95%] h-[95%] border border-cyan-400/20 rounded-full animate-revolve-slow"
              style={{ borderStyle: 'dashed' }}
            />
            <div 
              className="absolute w-[90%] h-[90%] border border-white/10 rounded-full animate-revolve-reverse"
              style={{ borderStyle: 'dotted' }}
            />
          </div>
        )}

        {/* 5. Deep Starfield */}
        <div className="absolute inset-0 pointer-events-none opacity-40">
          {stars.map((star) => (
            <div 
              key={star.id}
              className="absolute rounded-full transition-all duration-1000"
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: isDark ? emotionTheme.stars : emotionTheme.primary,
                boxShadow: `0 0 4px ${emotionTheme.primary}`,
                opacity: isActive ? 0.8 : 0.2,
                animation: `twinkle ${star.duration}s infinite ease-in-out ${star.delay}s`
              }}
            />
          ))}
        </div>

        {/* 6. Biological Energy Core */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div 
            className={`rounded-full blur-[40px] transition-all duration-500 ${isSpeaking ? 'animate-glow-pulse' : ''}`}
            style={{ 
              width: `${20 + intensity * 60}%`, 
              height: `${20 + intensity * 60}%`, 
              backgroundColor: emotionTheme.primary,
              opacity: 0.2 + (intensity * 0.8)
            }} 
          />
          <div 
            className={`w-4 h-4 rounded-full transition-all duration-200 ${isDark ? 'bg-white' : 'bg-black'}`}
            style={{ 
              transform: `scale(${1 + intensity * 4})`,
              boxShadow: `0 0 ${20 + intensity * 80}px ${emotionTheme.primary}, 0 0 ${40 + intensity * 100}px ${isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'}`
            }}
          />
        </div>

        {/* 7. Reflection Shell */}
        <div className="absolute inset-0 rounded-full pointer-events-none opacity-40">
          <div className={`absolute top-[5%] left-[10%] w-[30%] h-[20%] bg-gradient-to-br from-white/30 to-transparent rounded-full blur-[10px] -rotate-45`} />
        </div>
      </div>

      <style>{`
        @keyframes twinkle {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.5); opacity: 1; }
        }
        
        @keyframes breath {
          0%, 100% { transform: scale(1); filter: saturate(100%); }
          50% { transform: scale(1.1); filter: saturate(200%); }
        }

        @keyframes morph {
          0%, 100% { d: path("M50,20 Q65,20 80,50 T50,80 T20,50 T50,20"); }
          33% { d: path("M50,15 Q80,15 85,50 T50,85 T15,50 T50,15"); }
          66% { d: path("M50,25 Q60,25 75,50 T50,75 T25,50 T50,25"); }
        }

        @keyframes glow-pulse {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.2); }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0); }
          50% { transform: translateY(-15px) rotate(1deg); }
        }

        .animate-float { animation: float 10s ease-in-out infinite; }
        .animate-breath { animation: breath 2s ease-in-out infinite; }
        .animate-morph { animation: morph 12s ease-in-out infinite; }
        .animate-revolve-slow { animation: revolve 40s linear infinite; }
        .animate-revolve-reverse { animation: revolve 60s linear infinite reverse; }
        .animate-glow-pulse { animation: glow-pulse 2s ease-in-out infinite; }

        @keyframes revolve { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default AnokhaOrb;
