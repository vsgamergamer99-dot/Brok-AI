export type Role = 'user' | 'assistant';

export type ThemeMode = 'dark' | 'light' | 'blue' | 'green' | 'purple';

export type AppView = 'chat' | 'maps' | 'lens' | 'voice' | 'translator';

export interface GroundingSource {
  title: string;
  url: string;
}

export interface ImageAttachment {
  data: string; // base64 data URL
  mimeType: string;
  name?: string;
  size?: number;
}

export interface GeneratedImage {
  imageUrl: string;
  prompt: string;
  style?: string;
  aspectRatio?: string;
  timestamp: number;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  imageAttachment?: ImageAttachment;
  generatedImage?: GeneratedImage;
  groundingSources?: GroundingSource[];
  webSearchQueries?: string[];
  isStreaming?: boolean;
  isGeneratingImage?: boolean;
  error?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  isSignedIn: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  fontSize: 'sm' | 'md' | 'lg';
  webSearchEnabled: boolean;
  autoSpeak: boolean;
  voiceName: string; // 'Fenrir' | 'Puck' | 'Charon' | 'Browser'
  speechLanguage: 'auto' | 'hi-IN' | 'en-IN' | 'en-US';
  detailedReasoning: boolean;
}

export interface TranslationItem {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  pronunciation?: string;
  notes?: string;
  timestamp: number;
}

export type NearbyCategory = 'restaurant' | 'hospital' | 'school' | 'store' | 'tourist_attraction';

export interface MapMarkerItem {
  id: string;
  name: string;
  position: { lat: number; lng: number };
  category: string;
  address?: string;
  rating?: number;
  openNow?: boolean;
}
