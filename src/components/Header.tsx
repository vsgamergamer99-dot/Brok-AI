import React from 'react';
import {
  Menu,
  Plus,
  Settings,
  Volume2,
  VolumeX,
  Sparkles,
  Globe,
  Brain,
  MessageSquare,
  Compass,
  Camera,
  Mic,
  Languages,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { AppView } from '../types';

interface HeaderProps {
  theme: ThemeColors;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  webSearchEnabled: boolean;
  onToggleWebSearch: () => void;
  currentView: AppView;
  onSelectView: (view: AppView) => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  sidebarOpen,
  onToggleSidebar,
  onNewChat,
  onOpenSettings,
  autoSpeak,
  onToggleAutoSpeak,
  webSearchEnabled,
  onToggleWebSearch,
  currentView,
  onSelectView,
}) => {
  const navTabs: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'chat', label: 'Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'maps', label: 'Maps', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'lens', label: 'AI Lens', icon: <Camera className="w-3.5 h-3.5" /> },
    { id: 'voice', label: 'Voice', icon: <Mic className="w-3.5 h-3.5" /> },
    { id: 'translator', label: 'Translator', icon: <Languages className="w-3.5 h-3.5" /> },
  ];

  return (
    <header
      className={`h-14 px-3 sm:px-4 flex items-center justify-between border-b ${theme.border} ${theme.bgMain} transition-colors select-none z-20 shrink-0`}
    >
      {/* Left section: Hamburger / toggle + App Name */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          className={`p-2 rounded-lg transition-colors ${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10`}
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div
          onClick={() => onSelectView('chat')}
          className="flex items-center gap-2 cursor-pointer group"
          title="Go to Brok AI Home"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-400 flex items-center justify-center shadow-sm shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className={`font-bold tracking-tight text-lg ${theme.textPrimary}`}>
              BROK AI
            </span>
            <span className="hidden xl:inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20">
              <Brain className="w-3 h-3" />
              Gemini
            </span>
          </div>
        </div>
      </div>

      {/* Middle section: Top Navigation Tabs (Chat, Maps, Lens, Voice, Translator) */}
      <div className="hidden md:flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-xl border border-inherit">
        {navTabs.map((tab) => {
          const isActive = currentView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isActive
                  ? 'bg-amber-600 text-white shadow-xs'
                  : `${theme.textSecondary} hover:text-white hover:bg-black/10 dark:hover:bg-white/10`
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Web Search Grounding Quick Toggle */}
        <button
          onClick={onToggleWebSearch}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all border ${
            webSearchEnabled
              ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
              : 'opacity-60 hover:opacity-100 border-transparent text-zinc-400'
          }`}
          title={webSearchEnabled ? 'Google Web Search is active' : 'Enable Google Web Search'}
        >
          <Globe className={`w-3.5 h-3.5 ${webSearchEnabled ? 'text-blue-400' : ''}`} />
          <span className="hidden lg:inline">Web Search</span>
        </button>

        {/* Auto Voice Speak Toggle */}
        <button
          onClick={onToggleAutoSpeak}
          className={`p-2 rounded-lg transition-colors ${
            autoSpeak
              ? 'text-amber-400 bg-amber-500/15'
              : `${theme.textMuted} hover:bg-black/5 dark:hover:bg-white/5`
          }`}
          title={autoSpeak ? 'Voice output enabled (click to mute)' : 'Muted (click to enable auto-voice)'}
          aria-label="Toggle voice output"
        >
          {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* New Chat Button */}
        <button
          onClick={onNewChat}
          className={`p-2 rounded-lg transition-colors ${theme.textSecondary} hover:bg-black/5 dark:hover:bg-white/5`}
          title="New Chat (⌘K)"
          aria-label="New Chat"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className={`p-2 rounded-lg transition-colors ${theme.textSecondary} hover:bg-black/5 dark:hover:bg-white/5`}
          title="Settings"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
