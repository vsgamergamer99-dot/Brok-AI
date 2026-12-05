import React, { useState } from 'react';
import {
  Plus,
  MessageSquare,
  Trash2,
  Settings,
  X,
  Search,
  Sparkles,
  AlertTriangle,
  User,
  Clock,
  Compass,
  Camera,
  Mic,
  Languages,
} from 'lucide-react';
import { ChatSession, UserProfile, AppView } from '../types';
import { ThemeColors } from '../utils/theme';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeColors;
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onDeleteAllChats: () => void;
  onOpenSettings: () => void;
  user: UserProfile;
  currentView?: AppView;
  onSelectView?: (view: AppView) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  theme,
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onDeleteAllChats,
  onOpenSettings,
  user,
  currentView = 'chat',
  onSelectView,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [hoveredChatId, setHoveredChatId] = useState<string | null>(null);

  // Filter chats by search query
  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group chats by date (Today, Yesterday, Previous 7 Days, Older)
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;

  const groupedChats: { label: string; chats: ChatSession[] }[] = [];
  const today: ChatSession[] = [];
  const yesterday: ChatSession[] = [];
  const pastWeek: ChatSession[] = [];
  const older: ChatSession[] = [];

  filteredChats.forEach((chat) => {
    const diff = now - chat.updatedAt;
    if (diff < oneDay) {
      today.push(chat);
    } else if (diff < 2 * oneDay) {
      yesterday.push(chat);
    } else if (diff < 7 * oneDay) {
      pastWeek.push(chat);
    } else {
      older.push(chat);
    }
  });

  if (today.length > 0) groupedChats.push({ label: 'Today', chats: today });
  if (yesterday.length > 0) groupedChats.push({ label: 'Yesterday', chats: yesterday });
  if (pastWeek.length > 0) groupedChats.push({ label: 'Previous 7 Days', chats: pastWeek });
  if (older.length > 0) groupedChats.push({ label: 'Older', chats: older });

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-40 w-72 flex flex-col border-r ${theme.border} ${theme.bgSidebar} transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0 lg:border-r-0 lg:overflow-hidden'
        }`}
      >
        {/* Top Header & New Chat */}
        <div className="p-3.5 flex flex-col gap-2.5 border-b border-inherit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 px-1">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className={`font-semibold tracking-tight text-sm ${theme.textPrimary}`}>
                BROK AI
              </span>
            </div>
            <button
              onClick={onClose}
              className={`p-1.5 rounded-lg lg:hidden ${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10`}
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            onClick={() => {
              onNewChat();
              if (window.innerWidth < 1024) onClose();
            }}
            className={`w-full py-2.5 px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-all shadow-xs border ${
              theme.id === 'light'
                ? 'bg-zinc-900 text-white hover:bg-zinc-800 border-zinc-900'
                : 'bg-gradient-to-r from-amber-600 to-amber-500 text-white hover:brightness-110 border-amber-600/30'
            }`}
          >
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>New Chat</span>
            </div>
            <kbd className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded bg-black/20 text-white/90">
              ⌘K
            </kbd>
          </button>

          {/* Search Box (visible if chats exist) */}
          {chats.length > 0 && (
            <div className="relative">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${theme.textMuted}`} />
              <input
                type="text"
                placeholder="Search chats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-black/5 dark:bg-white/5 border ${theme.border} ${theme.textPrimary} placeholder:${theme.textMuted} focus:outline-hidden focus:ring-1 focus:ring-amber-500/50`}
              />
            </div>
          )}
        </div>

        {/* Google Services Tools Navigation */}
        {onSelectView && (
          <div className="px-2 pt-2.5 pb-2 border-b border-inherit space-y-1 shrink-0">
            <div className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.textMuted}`}>
              Google Services
            </div>
            {[
              { id: 'chat' as AppView, label: 'AI Chat', icon: <MessageSquare className="w-3.5 h-3.5 text-amber-500" /> },
              { id: 'maps' as AppView, label: 'Google Maps', icon: <Compass className="w-3.5 h-3.5 text-blue-400" /> },
              { id: 'lens' as AppView, label: 'Google Lens AI', icon: <Camera className="w-3.5 h-3.5 text-rose-400" /> },
              { id: 'voice' as AppView, label: 'Voice Assistant', icon: <Mic className="w-3.5 h-3.5 text-amber-400" /> },
              { id: 'translator' as AppView, label: 'Translator (100+)', icon: <Languages className="w-3.5 h-3.5 text-emerald-400" /> },
            ].map((tool) => {
              const isSelected = currentView === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => {
                    onSelectView(tool.id);
                    if (window.innerWidth < 1024) onClose();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    isSelected
                      ? `${theme.bgCard} ${theme.textPrimary} border ${theme.border} font-semibold shadow-2xs`
                      : `${theme.textSecondary} ${theme.bgCardHover}`
                  }`}
                >
                  {tool.icon}
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 select-none">
          {chats.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center p-4">
              <div className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center mb-2">
                <MessageSquare className={`w-5 h-5 ${theme.textMuted}`} />
              </div>
              <p className={`text-xs font-medium ${theme.textPrimary}`}>No conversations yet</p>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Start chatting to save your conversation history here.
              </p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="text-center py-8 text-xs text-zinc-400">
              No chats found matching "{searchQuery}"
            </div>
          ) : (
            groupedChats.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${theme.textMuted}`}>
                  {group.label}
                </div>
                {group.chats.map((chat) => {
                  const isActive = chat.id === activeChatId;
                  const isHovered = hoveredChatId === chat.id;

                  return (
                    <div
                      key={chat.id}
                      onMouseEnter={() => setHoveredChatId(chat.id)}
                      onMouseLeave={() => setHoveredChatId(null)}
                      onClick={() => {
                        onSelectChat(chat.id);
                        if (window.innerWidth < 1024) onClose();
                      }}
                      className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                        isActive
                          ? `${theme.bgCard} ${theme.textPrimary} font-medium border ${theme.border} shadow-2xs`
                          : `${theme.textSecondary} ${theme.bgCardHover}`
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-6">
                        <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-500' : theme.textMuted}`} />
                        <span className="truncate">{chat.title || 'Untitled Chat'}</span>
                      </div>

                      {/* Delete action button */}
                      {(isHovered || isActive) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(chat.id);
                          }}
                          className="absolute right-2 p-1 rounded-md text-zinc-400 hover:text-red-400 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                          title="Delete Chat"
                          aria-label="Delete Chat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Delete All Confirmation Modal / Bar */}
        {showClearConfirm ? (
          <div className="p-3 mx-2 mb-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs space-y-2">
            <div className="flex items-center gap-2 text-red-400 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Delete all chats?</span>
            </div>
            <p className="text-[11px] text-zinc-400">This action cannot be undone.</p>
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  onDeleteAllChats();
                  setShowClearConfirm(false);
                }}
                className="flex-1 py-1 px-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium text-center transition-colors"
              >
                Confirm
              </button>
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-1 px-2 rounded-lg bg-zinc-700/50 hover:bg-zinc-700 text-zinc-300 font-medium text-center transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          chats.length > 0 && (
            <div className="px-3 pb-2">
              <button
                onClick={() => setShowClearConfirm(true)}
                className={`w-full py-1.5 px-2.5 rounded-lg text-xs flex items-center justify-center gap-1.5 ${theme.textMuted} hover:text-red-400 hover:bg-red-500/10 transition-colors`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete all chats</span>
              </button>
            </div>
          )
        )}

        {/* Bottom User Profile & Settings */}
        <div className={`p-3 border-t ${theme.border} space-y-1.5`}>
          <div
            onClick={onOpenSettings}
            className={`flex items-center justify-between p-2 rounded-xl cursor-pointer ${theme.bgCardHover} transition-colors`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-7 h-7 rounded-full bg-zinc-700 shrink-0 object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div className="min-w-0">
                <p className={`text-xs font-medium truncate ${theme.textPrimary}`}>
                  {user.name}
                </p>
                <p className={`text-[10px] truncate ${theme.textMuted}`}>
                  {user.isSignedIn ? user.email : 'Guest Mode'}
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings();
              }}
              className={`p-1.5 rounded-lg ${theme.textMuted} hover:${theme.textPrimary}`}
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
