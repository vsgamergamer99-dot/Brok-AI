import { ChatSession, AppSettings, UserProfile } from '../types';

const CHATS_STORAGE_KEY = 'brok_ai_chats_v1';
const ACTIVE_CHAT_KEY = 'brok_ai_active_chat_id';
const SETTINGS_STORAGE_KEY = 'brok_ai_settings_v1';
const USER_STORAGE_KEY = 'brok_ai_user_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  fontSize: 'md',
  webSearchEnabled: true,
  autoSpeak: false,
  voiceName: 'Fenrir', // Natural male voice
  speechLanguage: 'auto',
  detailedReasoning: true,
};

export const DEFAULT_USER: UserProfile = {
  id: 'guest_user',
  name: 'User',
  email: 'user@brok.ai',
  avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=brok_user',
  isSignedIn: false,
};

export function loadChats(): ChatSession[] {
  try {
    const raw = localStorage.getItem(CHATS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading chats:', e);
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  } catch (e) {
    console.error('Error saving chats:', e);
  }
}

export function loadActiveChatId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_CHAT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveChatId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_CHAT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
  } catch (e) {
    console.error('Error saving active chat id:', e);
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Error saving settings:', e);
  }
}

export function loadUser(): UserProfile {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return DEFAULT_USER;
    return { ...DEFAULT_USER, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER;
  }
}

export function saveUser(user: UserProfile): void {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch (e) {
    console.error('Error saving user:', e);
  }
}

export function generateChatTitle(firstMessage: string): string {
  const clean = firstMessage.trim().replace(/[#*`_~]/g, '');
  if (!clean) return 'New Conversation';
  const firstLine = clean.split('\n')[0];
  if (firstLine.length <= 40) return firstLine;
  return firstLine.slice(0, 37) + '...';
}
