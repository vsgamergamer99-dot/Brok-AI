import React, { useState, useEffect, useRef } from 'react';
import {
  ChatSession,
  Message,
  ImageAttachment,
  AppSettings,
  UserProfile,
  AppView,
} from './types';
import {
  loadChats,
  saveChats,
  loadActiveChatId,
  saveActiveChatId,
  loadSettings,
  saveSettings,
  loadUser,
  saveUser,
  generateChatTitle,
} from './utils/storage';
import { THEMES } from './utils/theme';
import { speakText, stopSpeaking } from './utils/speech';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { EmptyState } from './components/EmptyState';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { SettingsModal } from './components/SettingsModal';
import { ImageModal } from './components/ImageModal';
import { CodePreviewModal } from './components/CodePreviewModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { GoogleMapsSection } from './components/GoogleMapsSection';
import { GoogleLensSection } from './components/GoogleLensSection';
import { TranslatorSection } from './components/TranslatorSection';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => loadActiveChatId());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [user, setUser] = useState<UserProfile>(() => loadUser());

  const [currentView, setCurrentView] = useState<AppView>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  const [activeImagePreview, setActiveImagePreview] = useState<{
    imageUrl: string;
    prompt: string;
  } | null>(null);

  const [activeCodePreview, setActiveCodePreview] = useState<{
    code: string;
    language: string;
  } | null>(null);

  const [networkError, setNetworkError] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Active theme colors
  const currentTheme = THEMES[settings.theme] || THEMES.dark;

  // Persist chats, settings, user
  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveUser(user);
  }, [user]);

  // Google Maps Platform Demo Key Tier-1/2 Quota Defense listener
  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + K for New Chat
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Responsive sidebar open on desktop screens initially
  useEffect(() => {
    if (window.innerWidth >= 1024) {
      setSidebarOpen(true);
    }
  }, []);

  // Scroll to bottom when messages update
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeChat = chats.find((c) => c.id === activeChatId) || null;
  const messages = activeChat ? activeChat.messages : [];

  useEffect(() => {
    if (currentView === 'chat') {
      scrollToBottom();
    }
  }, [messages.length, messages[messages.length - 1]?.content, currentView]);

  // Create new chat
  const handleNewChat = () => {
    stopSpeaking();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsGenerating(false);
    setActiveChatId(null);
    setCurrentView('chat');
  };

  // Select existing chat
  const handleSelectChat = (chatId: string) => {
    stopSpeaking();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsGenerating(false);
    setActiveChatId(chatId);
    setCurrentView('chat');
  };

  // Delete single chat
  const handleDeleteChat = (chatId: string) => {
    setChats((prev) => prev.filter((c) => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
    }
  };

  // Delete all chats
  const handleDeleteAllChats = () => {
    stopSpeaking();
    setChats([]);
    setActiveChatId(null);
    setCurrentView('chat');
  };

  // Stop active generation
  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);

    // Turn off streaming flag on the last message
    if (activeChatId) {
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === activeChatId) {
            const updated = [...c.messages];
            const last = updated[updated.length - 1];
            if (last && last.role === 'assistant') {
              last.isStreaming = false;
              last.isGeneratingImage = false;
            }
            return { ...c, messages: updated };
          }
          return c;
        })
      );
    }
  };

  // Send message and stream Gemini response
  const handleSendMessage = async (
    text: string,
    imageAttachment?: ImageAttachment
  ) => {
    if (!text.trim() && !imageAttachment) return;
    setNetworkError(null);
    setCurrentView('chat');

    let currentChatId = activeChatId;

    // Create user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
      imageAttachment,
    };

    // If starting from an empty state (no active chat)
    if (!currentChatId) {
      currentChatId = `chat-${Date.now()}`;
      const newChat: ChatSession = {
        id: currentChatId,
        title: generateChatTitle(text || 'Image Analysis'),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [userMessage],
      };

      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(currentChatId);
    } else {
      // Append to current chat
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === currentChatId) {
            return {
              ...c,
              updatedAt: Date.now(),
              messages: [...c.messages, userMessage],
            };
          }
          return c;
        })
      );
    }

    // Append initial assistant placeholder
    const assistantMessageId = `asst-${Date.now()}`;
    const assistantPlaceholder: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isStreaming: true,
      isGeneratingImage: false,
    };

    setChats((prev) =>
      prev.map((c) => {
        if (c.id === currentChatId) {
          return {
            ...c,
            messages: [...c.messages, assistantPlaceholder],
          };
        }
        return c;
      })
    );

    setIsGenerating(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // Prepare message history to preserve context
      const chatTarget = chats.find((c) => c.id === currentChatId);
      const existingHistory = chatTarget ? chatTarget.messages : [];
      const fullHistory = [...existingHistory, userMessage];

      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: fullHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          webSearchEnabled: settings.webSearchEnabled,
          imageAttachment: imageAttachment
            ? {
                data: imageAttachment.data,
                mimeType: imageAttachment.mimeType,
              }
            : null,
        }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server returned error status ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No readable stream from server.');

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const block of lines) {
          if (!block.trim()) continue;

          let eventType = 'message';
          let dataStr = '';

          const eventMatch = block.match(/^event:\s*(.+)$/m);
          if (eventMatch) {
            eventType = eventMatch[1].trim();
          }

          const dataMatch = block.match(/^data:\s*(.+)$/m);
          if (dataMatch) {
            dataStr = dataMatch[1].trim();
          }

          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);

            if (eventType === 'chunk') {
              accumulatedText += data.text || '';
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                content: accumulatedText,
              }));
            } else if (eventType === 'grounding') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                groundingSources: data.sources || [],
                webSearchQueries: data.queries || [],
              }));
            } else if (eventType === 'image_generating') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                isGeneratingImage: true,
              }));
            } else if (eventType === 'image_ready') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                isGeneratingImage: false,
                generatedImage: {
                  imageUrl: data.imageUrl,
                  prompt: data.prompt,
                  style: data.style,
                  timestamp: Date.now(),
                },
              }));
            } else if (eventType === 'image_error') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                isGeneratingImage: false,
                error: (msg.error ? msg.error + '\n' : '') + `Image generation note: ${data.error}`,
              }));
            } else if (eventType === 'error') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                isStreaming: false,
                isGeneratingImage: false,
                error: data.message || 'An error occurred during response generation.',
              }));
            } else if (eventType === 'done') {
              updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
                ...msg,
                isStreaming: false,
                isGeneratingImage: false,
              }));

              // If Auto-Speak is enabled, speak the answer
              if (settings.autoSpeak && accumulatedText) {
                speakText(accumulatedText, assistantMessageId, {
                  voice: settings.voiceName,
                });
              }
            }
          } catch (e) {
            console.error('Error parsing SSE block:', e);
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream generation aborted by user.');
      } else {
        console.error('Chat error:', err);
        setNetworkError(err.message || 'Network request failed.');
        updateAssistantMessage(currentChatId, assistantMessageId, (msg) => ({
          ...msg,
          isStreaming: false,
          isGeneratingImage: false,
          error: err.message || 'Failed to connect to Brok AI brain. Please verify your connection.',
        }));
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  // Helper to update specific assistant message
  const updateAssistantMessage = (
    chatId: string,
    messageId: string,
    updater: (msg: Message) => Message
  ) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id === chatId) {
          const updatedMessages = c.messages.map((m) =>
            m.id === messageId ? updater(m) : m
          );
          return {
            ...c,
            updatedAt: Date.now(),
            messages: updatedMessages,
          };
        }
        return c;
      })
    );
  };

  // Voice assistant message handler
  const handleVoiceMessage = async (spokenText: string): Promise<string> => {
    let responseText = '';
    await handleSendMessage(spokenText);

    // Wait until response accumulates or returns
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        const c = chats.find((chat) => chat.id === activeChatId);
        const lastMsg = c?.messages[c.messages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.isStreaming) {
          clearInterval(checkInterval);
          resolve(lastMsg.content || 'I completed your request.');
        }
      }, 500);

      // Timeout safety after 25s
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve('I have processed your voice prompt.');
      }, 25000);
    });
  };

  // Regenerate last response
  const handleRegenerate = () => {
    if (!activeChat || isGenerating) return;
    const msgs = activeChat.messages;
    if (msgs.length === 0) return;

    // Find last user message
    let lastUserMessage: Message | null = null;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserMessage = msgs[i];
        break;
      }
    }

    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.content, lastUserMessage.imageAttachment);
    }
  };

  return (
    <div
      className={`h-[100dvh] w-full flex flex-col overflow-hidden ${currentTheme.bgMain} ${currentTheme.textPrimary} transition-colors font-sans antialiased select-auto`}
    >
      {/* Google Maps Quota Exceeded Sticky Top Bar (Mandatory Section 8 Defense) */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm shrink-0">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Header */}
      <Header
        theme={currentTheme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onNewChat={handleNewChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
        autoSpeak={settings.autoSpeak}
        onToggleAutoSpeak={() =>
          setSettings((s) => ({ ...s, autoSpeak: !s.autoSpeak }))
        }
        webSearchEnabled={settings.webSearchEnabled}
        onToggleWebSearch={() =>
          setSettings((s) => ({ ...s, webSearchEnabled: !s.webSearchEnabled }))
        }
        currentView={currentView}
        onSelectView={(v) => setCurrentView(v)}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          theme={currentTheme}
          chats={chats}
          activeChatId={activeChatId}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
          onDeleteAllChats={handleDeleteAllChats}
          onOpenSettings={() => setIsSettingsOpen(true)}
          user={user}
          currentView={currentView}
          onSelectView={(v) => setCurrentView(v)}
        />

        {/* Central Dynamic View Area */}
        <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
          {/* Network Failure Banner */}
          {networkError && (
            <div className="mx-4 mt-2 p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs flex items-center justify-between z-20">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{networkError}</span>
              </div>
              <button
                onClick={() => setNetworkError(null)}
                className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white font-medium"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* VIEW 1: GOOGLE MAPS PLATFORM SECTION */}
          {currentView === 'maps' && (
            <GoogleMapsSection
              theme={currentTheme}
              onBackToChat={() => setCurrentView('chat')}
            />
          )}

          {/* VIEW 2: GOOGLE LENS AI VISION SECTION */}
          {currentView === 'lens' && (
            <GoogleLensSection
              theme={currentTheme}
              onBackToChat={() => setCurrentView('chat')}
              voiceName={settings.voiceName}
            />
          )}

          {/* VIEW 3: VOICE ASSISTANT STANDALONE SECTION */}
          {currentView === 'voice' && (
            <VoiceAssistantModal
              isOpen={true}
              onClose={() => setCurrentView('chat')}
              theme={currentTheme}
              voiceName={settings.voiceName}
              speechLanguage={settings.speechLanguage}
              onSendVoiceMessage={handleVoiceMessage}
              isStandaloneView={true}
            />
          )}

          {/* VIEW 4: ADVANCED TRANSLATOR SECTION */}
          {currentView === 'translator' && (
            <TranslatorSection
              theme={currentTheme}
              onBackToChat={() => setCurrentView('chat')}
              voiceName={settings.voiceName}
            />
          )}

          {/* VIEW 5: CLASSIC BROK AI CHAT */}
          {currentView === 'chat' && (
            <>
              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col">
                {!activeChat || messages.length === 0 ? (
                  <EmptyState
                    theme={currentTheme}
                    onSelectPrompt={(prompt) => handleSendMessage(prompt)}
                    onSelectFeature={(v) => setCurrentView(v)}
                  />
                ) : (
                  <div className="flex-1 flex flex-col divide-y divide-inherit">
                    {messages.map((message, idx) => (
                      <ChatMessage
                        key={message.id || idx}
                        message={message}
                        theme={currentTheme}
                        voiceName={settings.voiceName}
                        onRegenerate={
                          idx === messages.length - 1 && message.role === 'assistant'
                            ? handleRegenerate
                            : undefined
                        }
                        onPreviewCode={(code, lang) =>
                          setActiveCodePreview({ code, language: lang })
                        }
                        onPreviewImage={(imageUrl, prompt) =>
                          setActiveImagePreview({ imageUrl, prompt })
                        }
                      />
                    ))}
                    <div ref={messagesEndRef} className="h-4 shrink-0" />
                  </div>
                )}
              </div>

              {/* Bottom Chat Input with Camera and Attachment buttons */}
              <div className="shrink-0">
                <ChatInput
                  theme={currentTheme}
                  onSendMessage={handleSendMessage}
                  onStopGeneration={handleStopGeneration}
                  isGenerating={isGenerating}
                  webSearchEnabled={settings.webSearchEnabled}
                  onToggleWebSearch={() =>
                    setSettings((s) => ({
                      ...s,
                      webSearchEnabled: !s.webSearchEnabled,
                    }))
                  }
                  speechLanguage={settings.speechLanguage}
                  onOpenCamera={() => setCurrentView('lens')}
                />
              </div>
            </>
          )}
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(newSettings) =>
          setSettings((s) => ({ ...s, ...newSettings }))
        }
        user={user}
        onUpdateUser={setUser}
        theme={currentTheme}
        chats={chats}
        onClearAllChats={handleDeleteAllChats}
      />

      {/* Image Lightbox Preview Modal */}
      <ImageModal
        isOpen={Boolean(activeImagePreview)}
        onClose={() => setActiveImagePreview(null)}
        imageUrl={activeImagePreview?.imageUrl || null}
        prompt={activeImagePreview?.prompt || ''}
        theme={currentTheme}
      />

      {/* Code Live Preview Modal */}
      <CodePreviewModal
        isOpen={Boolean(activeCodePreview)}
        onClose={() => setActiveCodePreview(null)}
        code={activeCodePreview?.code || ''}
        language={activeCodePreview?.language || ''}
        theme={currentTheme}
      />

      {/* Voice Assistant Modal (if triggered via shortcut or modal button) */}
      {isVoiceModalOpen && currentView !== 'voice' && (
        <VoiceAssistantModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          theme={currentTheme}
          voiceName={settings.voiceName}
          speechLanguage={settings.speechLanguage}
          onSendVoiceMessage={handleVoiceMessage}
        />
      )}
    </div>
  );
}
