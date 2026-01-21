
import React, { useState } from 'react';
import { VoiceConfig, Language, VOICES, VoiceProfile } from '../types';

interface SettingsPanelProps {
  config: VoiceConfig;
  onChange: (config: VoiceConfig) => void;
  isVoiceActive: boolean;
  profiles: VoiceProfile[];
  onSaveProfile: (name: string) => void;
  onSelectProfile: (profile: VoiceProfile) => void;
  onDeleteProfile: (id: string) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  config, 
  onChange, 
  isVoiceActive, 
  profiles, 
  onSaveProfile, 
  onSelectProfile, 
  onDeleteProfile 
}) => {
  const [newProfileName, setNewProfileName] = useState('');

  const handleSave = () => {
    if (newProfileName.trim()) {
      onSaveProfile(newProfileName.trim());
      setNewProfileName('');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-4">
      {/* 1. Saved Profiles Section */}
      <div className="space-y-3 sm:space-y-4">
        <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">Vocal Memory (Profiles)</label>
        
        <div className="flex gap-2">
          <input 
            type="text" 
            placeholder="Name profile..."
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            disabled={isVoiceActive}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-white placeholder:text-slate-600"
          />
          <button 
            onClick={handleSave}
            disabled={!newProfileName.trim() || isVoiceActive}
            className="bg-blue-600 hover:bg-blue-500 text-white px-3 sm:px-4 py-2 rounded-xl text-[10px] font-bold transition-colors disabled:opacity-30"
          >
            SAVE
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 max-h-32 overflow-y-auto pr-1 scrollbar-none">
          {profiles.length === 0 ? (
            <div className="text-[10px] text-slate-600 italic py-2">No custom profiles saved yet.</div>
          ) : (
            profiles.map(p => (
              <div key={p.id} className="group flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
                <button 
                  onClick={() => onSelectProfile(p)}
                  disabled={isVoiceActive}
                  className="flex-1 text-left overflow-hidden"
                >
                  <div className="text-xs font-medium text-slate-200 truncate">{p.name}</div>
                  <div className="text-[9px] text-slate-500 uppercase tracking-tighter truncate">{p.config.personaId} • {p.config.language}</div>
                </button>
                <button 
                  onClick={() => onDeleteProfile(p.id)}
                  disabled={isVoiceActive}
                  className="p-1.5 opacity-60 sm:opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all disabled:hidden"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="w-full h-px bg-white/5" />

      {/* 2. Audio Customization Section */}
      <div className="space-y-6">
        {/* Vocal Persona Selection */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-pink-400 mb-3">Identity (Personas)</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 scrollbar-none">
            {VOICES.map((v) => (
              <button
                key={v.id}
                disabled={isVoiceActive}
                onClick={() => onChange({ ...config, personaId: v.id, voiceName: v.technicalName })}
                className={`flex flex-col p-3 rounded-xl border transition-all text-left relative group ${
                  config.personaId === v.id 
                    ? 'bg-white/10 border-white text-white shadow-[0_0_15px_rgba(255,255,255,0.05)]' 
                    : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                } disabled:opacity-50`}
              >
                <div className="flex justify-between items-start mb-1 gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase truncate">{v.name}</span>
                  <span className={`text-[8px] px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${v.gender === 'male' ? 'bg-blue-500/20 text-blue-400' : 'bg-pink-500/20 text-pink-400'}`}>
                    {v.gender}
                  </span>
                </div>
                <div className="text-[9px] text-slate-500 leading-tight">{v.description}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Language Protocol */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400 mb-2">Base Language Protocol</label>
          <div className="relative">
            <select 
              disabled={isVoiceActive}
              className="w-full bg-slate-900 border border-white/5 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all text-white appearance-none cursor-pointer"
              value={config.language}
              onChange={(e) => onChange({ ...config, language: e.target.value as Language })}
            >
              {Object.values(Language).map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none opacity-40">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </div>
          </div>
        </div>
      </div>
      
      <p className="text-[9px] text-slate-600 leading-relaxed italic border-t border-white/5 pt-4">
        *Anokha recognizes accent commands natively. Just ask to switch to a specific regional lilt.
      </p>
    </div>
  );
};

export default SettingsPanel;
