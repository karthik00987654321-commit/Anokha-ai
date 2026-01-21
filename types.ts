
export enum Language {
  AUTO = 'Auto-Detect (Polyglot)',
  ENGLISH = 'English (Indian Accent)',
  HINDI = 'Hindi (हिन्दी)',
  KANNADA = 'Kannada (ಕನ್ನಡ)',
  TAMIL = 'Tamil (தமிழ்)',
  TELUGU = 'Telugu (తెలుగు)',
  MALAYALAM = 'Malayalam (മലയാളം)',
  BENGALI = 'Bengali (বাংলা)',
  GUJARATI = 'Gujarati (ગુજરાતી)',
  MARATHI = 'Marathi (मراठी)',
  PUNJABI = 'Punjabi (ਪੰਜਾਬੀ)',
  URDU = 'Urdu (اردو)',
  SANSKRIT = 'Sanskrit (संस्कृतम्)'
}

export type Theme = 'light' | 'dark';

export type Emotion = 'neutral' | 'warm' | 'serious' | 'bright' | 'calm' | 'love' | 'sad' | 'joy' | 'annoyed' | 'musical';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  emotion?: Emotion;
  imageData?: string;
  sources?: { uri: string; title?: string }[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  lastUpdated: number;
}

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface VoiceMetadata {
  id: string;
  name: string;
  technicalName: VoiceName;
  gender: 'male' | 'female';
  description: string;
  characteristics: string;
  region?: string;
}

export const VOICES: VoiceMetadata[] = [
  // Indian Female Personas
  { id: 'ananya', name: 'Ananya', technicalName: 'Zephyr', gender: 'female', description: 'Graceful & Poetic', characteristics: 'Warm, refined Indian feminine persona', region: 'Pan-India' },
  { id: 'saanvi', name: 'Saanvi', technicalName: 'Kore', gender: 'female', description: 'Kind & Professional', characteristics: 'Bright, articulate, modern Indian female', region: 'South' },
  { id: 'diya', name: 'Diya', technicalName: 'Zephyr', gender: 'female', description: 'Vibrant & Musical', characteristics: 'Energetic, high-spirit, expressive', region: 'West' },
  { id: 'myra', name: 'Myra', technicalName: 'Kore', gender: 'female', description: 'Warm & Emathetic', characteristics: 'Soft, motherly, deeply caring', region: 'North' },
  
  // Indian Male Personas
  { id: 'arjun', name: 'Arjun', technicalName: 'Charon', gender: 'male', description: 'Noble & Grounded', characteristics: 'Deep, resonant, classic Indian male gravitas', region: 'Pan-India' },
  { id: 'aarav', name: 'Aarav', technicalName: 'Puck', gender: 'male', description: 'Bright & Intellectual', characteristics: 'Youthful, energetic, witty Indian persona', region: 'South' },
  { id: 'kabir', name: 'Kabir', technicalName: 'Charon', gender: 'male', description: 'Reflective & Deep', characteristics: 'Calm, authoritative, philosophical', region: 'North' },
  { id: 'ishaan', name: 'Ishaan', technicalName: 'Fenrir', gender: 'male', description: 'Spiritual & Calm', characteristics: 'Mellow, steady, peaceful Indian masculine', region: 'South' }
];

export interface VoiceConfig {
  personaId: string;
  voiceName: VoiceName;
  language: Language;
}

export interface VoiceProfile {
  id: string;
  name: string;
  config: VoiceConfig;
}
