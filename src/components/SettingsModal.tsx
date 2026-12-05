import React, { useState } from 'react';
import {
  X,
  User,
  Palette,
  Brain,
  Volume2,
  Trash2,
  Download,
  Check,
  Sparkles,
  ShieldCheck,
  LogIn,
  LogOut,
  UserPlus,
  Key,
} from 'lucide-react';
import { AppSettings, ThemeMode, UserProfile, ChatSession } from '../types';
import { THEMES, ThemeColors } from '../utils/theme';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  user: UserProfile;
  onUpdateUser: (newUser: UserProfile) => void;
  theme: ThemeColors;
  chats: ChatSession[];
  onClearAllChats: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  user,
  onUpdateUser,
  theme,
  chats,
  onClearAllChats,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'theme' | 'brain' | 'voice' | 'data'>('theme');
  const [authMode, setAuthMode] = useState<'view' | 'signin' | 'signup'>('view');
  const [authName, setAuthName] = useState(user.name);
  const [authEmail, setAuthEmail] = useState(user.email);
  const [authPassword, setAuthPassword] = useState('');
  const [copiedKeyInfo, setCopiedKeyInfo] = useState(false);

  if (!isOpen) return null;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;
    onUpdateUser({
      ...user,
      name: authName || authEmail.split('@')[0],
      email: authEmail,
      isSignedIn: true,
    });
    setAuthMode('view');
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;
    onUpdateUser({
      ...user,
      name: authName || 'Brok Explorer',
      email: authEmail,
      isSignedIn: true,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${authName || authEmail}`,
    });
    setAuthMode('view');
  };

  const handleSignOut = () => {
    onUpdateUser({
      id: 'guest_user',
      name: 'User',
      email: 'user@brok.ai',
      avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=brok_user',
      isSignedIn: false,
    });
    setAuthMode('view');
  };

  const handleExportData = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(chats, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `brok_ai_chats_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={`w-full max-w-2xl max-h-[90vh] rounded-2xl border ${theme.border} ${theme.bgCard} shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Modal Header */}
        <div className={`p-4 sm:p-5 border-b ${theme.border} flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className={`text-base sm:text-lg font-bold tracking-tight ${theme.textPrimary}`}>
                Settings & Configuration
              </h2>
              <p className={`text-xs ${theme.textMuted}`}>BROK AI System & Preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl ${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10 transition-colors`}
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className={`flex items-center border-b ${theme.border} px-4 gap-1 overflow-x-auto select-none shrink-0`}>
          <button
            onClick={() => setActiveTab('theme')}
            className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'theme'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Theme & Colors</span>
          </button>
          <button
            onClick={() => setActiveTab('brain')}
            className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'brain'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Gemini Brain</span>
          </button>
          <button
            onClick={() => setActiveTab('voice')}
            className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'voice'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Voice & Audio</span>
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Account</span>
          </button>
          <button
            onClick={() => setActiveTab('data')}
            className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'data'
                ? 'border-amber-500 text-amber-500'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Data & History</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB: THEME */}
          {activeTab === 'theme' && (
            <div className="space-y-5">
              <div>
                <h3 className={`text-sm font-semibold mb-1 ${theme.textPrimary}`}>
                  Color Theme
                </h3>
                <p className={`text-xs mb-3 ${theme.textMuted}`}>
                  Choose between Light, Dark, or rich color styles (Blue, Green, Purple).
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(THEMES) as ThemeMode[]).map((themeKey) => {
                    const t = THEMES[themeKey];
                    const isSelected = settings.theme === themeKey;
                    return (
                      <button
                        key={themeKey}
                        onClick={() => onUpdateSettings({ theme: themeKey })}
                        className={`p-3 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                          isSelected
                            ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-500/5'
                            : 'border-inherit hover:border-amber-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                            {t.name}
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-amber-500" />}
                        </div>
                        {/* Swatch preview */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <div className={`w-4 h-4 rounded-full ${t.bgMain} border border-white/20 shadow-xs`} />
                          <div className={`w-4 h-4 rounded-full ${t.bgCard} border border-white/20`} />
                          <div className={`w-4 h-4 rounded-full ${t.accent}`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Size */}
              <div className="pt-3 border-t border-inherit">
                <h3 className={`text-sm font-semibold mb-1 ${theme.textPrimary}`}>
                  Font Size
                </h3>
                <div className="flex items-center gap-2 mt-2">
                  {(['sm', 'md', 'lg'] as const).map((size) => (
                    <button
                      key={size}
                      onClick={() => onUpdateSettings({ fontSize: size })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        settings.fontSize === size
                          ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                          : 'border-inherit text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {size === 'sm' ? 'Compact' : size === 'md' ? 'Default' : 'Comfortable'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: GEMINI BRAIN */}
          {activeTab === 'brain' && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs">
                  <Brain className="w-4 h-4" />
                  <span>Official Gemini API Intelligence Engine</span>
                </div>
                <p className={`text-xs ${theme.textSecondary}`}>
                  Primary brain powered by <strong>gemini-4-hydrogen</strong> with multi-turn conversation memory, code generation, step-by-step mathematical reasoning, and multimodal image inspection.
                </p>
              </div>

              <div className="space-y-4">
                {/* Google Web Search Grounding */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-inherit">
                  <div>
                    <p className={`text-xs font-semibold ${theme.textPrimary}`}>
                      Live Google Web Search Grounding
                    </p>
                    <p className={`text-[11px] ${theme.textMuted}`}>
                      Enables Brok AI to browse the live web for current facts, news, and cite sources.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.webSearchEnabled}
                    onChange={(e) => onUpdateSettings({ webSearchEnabled: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                {/* Step-by-Step Reasoning */}
                <div className="flex items-center justify-between p-3 rounded-xl border border-inherit">
                  <div>
                    <p className={`text-xs font-semibold ${theme.textPrimary}`}>
                      Step-by-Step Reasoning for Maths & Logic
                    </p>
                    <p className={`text-[11px] ${theme.textMuted}`}>
                      Breaks down complex mathematical proofs, physics, and algorithm problems cleanly.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.detailedReasoning}
                    onChange={(e) => onUpdateSettings({ detailedReasoning: e.target.checked })}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                </div>

                {/* System Prompt & Identity Info */}
                <div className="p-3 rounded-xl border border-inherit space-y-1.5">
                  <p className={`text-xs font-semibold ${theme.textPrimary}`}>
                    Brok AI Persona & Creator
                  </p>
                  <p className={`text-xs ${theme.textSecondary}`}>
                    "I was made by Sir Sanyam Harshwal." Friendly, natural, and helpful companion that talks like a friend in English.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB: VOICE & AUDIO */}
          {activeTab === 'voice' && (
            <div className="space-y-5">
              <div>
                <h3 className={`text-sm font-semibold mb-1 ${theme.textPrimary}`}>
                  Natural Male Voice Engine
                </h3>
                <p className={`text-xs mb-3 ${theme.textMuted}`}>
                  Brok AI answers with official Gemini Text-to-Speech (gemini-3.8-flash-lite-tts) or natural browser speech.
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'Fenrir', label: 'Fenrir (Deep Male)' },
                    { id: 'Puck', label: 'Puck (Engaging Male)' },
                    { id: 'Charon', label: 'Charon (Calm Male)' },
                    { id: 'Browser', label: 'Device Native Voice' },
                  ].map((voice) => (
                    <button
                      key={voice.id}
                      onClick={() => onUpdateSettings({ voiceName: voice.id })}
                      className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-colors flex items-center justify-between ${
                        settings.voiceName === voice.id
                          ? 'border-amber-500 bg-amber-500/10 text-amber-500'
                          : 'border-inherit text-zinc-300 hover:border-amber-500/30'
                      }`}
                    >
                      <span>{voice.label}</span>
                      {settings.voiceName === voice.id && <Check className="w-3.5 h-3.5 text-amber-500" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Auto Speak Toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-inherit">
                <div>
                  <p className={`text-xs font-semibold ${theme.textPrimary}`}>
                    Auto-Speak Responses
                  </p>
                  <p className={`text-[11px] ${theme.textMuted}`}>
                    Automatically reads assistant answers aloud upon arrival.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoSpeak}
                  onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </div>

              {/* Speech Recognition Language */}
              <div>
                <h3 className={`text-sm font-semibold mb-1 ${theme.textPrimary}`}>
                  Mic Recognition Language
                </h3>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[
                    { id: 'auto', label: 'Hinglish / Auto' },
                    { id: 'hi-IN', label: 'Hindi (हिन्दी)' },
                    { id: 'en-US', label: 'English' },
                  ].map((l) => (
                    <button
                      key={l.id}
                      onClick={() => onUpdateSettings({ speechLanguage: l.id as any })}
                      className={`p-2 rounded-lg text-xs font-medium border text-center transition-colors ${
                        settings.speechLanguage === l.id
                          ? 'border-amber-500 bg-amber-500/10 text-amber-500'
                          : 'border-inherit text-zinc-300 hover:text-white'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: ACCOUNT / PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {authMode === 'view' ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-inherit">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-14 h-14 rounded-full bg-zinc-700 object-cover border-2 border-amber-500/40"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className={`text-base font-semibold ${theme.textPrimary}`}>
                          {user.name}
                        </h4>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          user.isSignedIn
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-zinc-700/50 text-zinc-300'
                        }`}>
                          {user.isSignedIn ? 'Signed In' : 'Guest'}
                        </span>
                      </div>
                      <p className={`text-xs ${theme.textMuted}`}>{user.email}</p>
                    </div>
                  </div>

                  {user.isSignedIn ? (
                    <button
                      onClick={handleSignOut}
                      className="w-full py-2.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setAuthMode('signin')}
                        className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Sign In</span>
                      </button>
                      <button
                        onClick={() => setAuthMode('signup')}
                        className="flex-1 py-2.5 rounded-xl border border-inherit text-zinc-300 hover:bg-black/10 dark:hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Create Account</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={authMode === 'signin' ? handleSignIn : handleSignUp}
                  className="space-y-3.5 max-w-sm mx-auto"
                >
                  <h4 className={`text-sm font-bold ${theme.textPrimary}`}>
                    {authMode === 'signin' ? 'Sign In to BROK AI' : 'Create your BROK AI Account'}
                  </h4>

                  {authMode === 'signup' && (
                    <div>
                      <label className={`block text-xs font-medium mb-1 ${theme.textMuted}`}>
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="e.g. Sanyam"
                        className={`w-full p-2.5 rounded-xl text-xs bg-black/10 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
                      />
                    </div>
                  )}

                  <div>
                    <label className={`block text-xs font-medium mb-1 ${theme.textMuted}`}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`w-full p-2.5 rounded-xl text-xs bg-black/10 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1 ${theme.textMuted}`}>
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full p-2.5 rounded-xl text-xs bg-black/10 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
                    >
                      {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('view')}
                      className="px-3 py-2 rounded-xl border border-inherit text-zinc-400 hover:text-white text-xs transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB: DATA & STORAGE */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl border border-inherit flex items-center justify-between">
                <div>
                  <p className={`text-xs font-semibold ${theme.textPrimary}`}>
                    Total Saved Chats
                  </p>
                  <p className={`text-[11px] ${theme.textMuted}`}>
                    {chats.length} conversations stored in browser local storage
                  </p>
                </div>
                <button
                  onClick={handleExportData}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-zinc-300 flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>

              {/* Clear History */}
              <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-500/5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-red-400">
                    Clear All Chat History
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Permanently delete all conversation records from this device.
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete all chats? This cannot be undone.')) {
                      onClearAllChats();
                      onClose();
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={`p-4 border-t ${theme.border} flex items-center justify-between bg-black/5 dark:bg-white/2`}>
          <div className="text-[11px] text-zinc-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Official Gemini API • Secure Server-Side</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
