import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Plus,
  Camera,
  Mic,
  MicOff,
  Image as ImageIcon,
  X,
  Globe,
  Sparkles,
  Paperclip,
} from 'lucide-react';
import { ImageAttachment } from '../types';
import { ThemeColors } from '../utils/theme';
import { SpeechRecognizer } from '../utils/speech';

interface ChatInputProps {
  theme: ThemeColors;
  onSendMessage: (text: string, imageAttachment?: ImageAttachment) => void;
  onStopGeneration?: () => void;
  isGenerating: boolean;
  webSearchEnabled: boolean;
  onToggleWebSearch: () => void;
  speechLanguage: string;
  onOpenCamera?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  theme,
  onSendMessage,
  onStopGeneration,
  isGenerating,
  webSearchEnabled,
  onToggleWebSearch,
  speechLanguage,
  onOpenCamera,
}) => {
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<ImageAttachment | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceInterim, setVoiceInterim] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);

  // Initialize Speech Recognizer
  useEffect(() => {
    recognizerRef.current = new SpeechRecognizer();
    recognizerRef.current.setLanguage(speechLanguage);

    return () => {
      recognizerRef.current?.stop();
    };
  }, [speechLanguage]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(scrollHeight, 200)}px`;
    }
  }, [inputText, voiceInterim]);

  const handleSend = () => {
    const textToSend = (inputText + (voiceInterim ? ' ' + voiceInterim : '')).trim();

    if (!textToSend && !attachedImage) return;
    if (isGenerating) return;

    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      setVoiceInterim('');
    }

    onSendMessage(textToSend, attachedImage || undefined);
    setInputText('');
    setAttachedImage(null);
    setVoiceInterim('');

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Image file handler (Upload / Drag-drop / Paste)
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      setAttachedImage({
        data: base64Data,
        mimeType: file.type,
        name: file.name,
        size: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Paste image directly into textarea
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          processImageFile(file);
          e.preventDefault();
          break;
        }
      }
    }
  };

  // Drag and drop image
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processImageFile(file);
    }
  };

  // Mic speech recognition toggle
  const handleToggleMic = () => {
    if (!recognizerRef.current || !recognizerRef.current.isSupported()) {
      alert('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      recognizerRef.current.stop();
      setIsListening(false);
      if (voiceInterim) {
        setInputText((prev) => (prev ? prev + ' ' + voiceInterim : voiceInterim));
        setVoiceInterim('');
      }
    } else {
      const started = recognizerRef.current.start(
        (transcript, isFinal) => {
          if (isFinal) {
            setInputText((prev) => (prev ? prev + ' ' + transcript : transcript));
            setVoiceInterim('');
          } else {
            setVoiceInterim(transcript);
          }
        },
        (error) => {
          console.warn('Speech error:', error);
          setIsListening(false);
        },
        () => {
          setIsListening(false);
        }
      );

      if (started) {
        setIsListening(true);
      }
    }
  };

  const canSend = (inputText.trim().length > 0 || attachedImage !== null) && !isGenerating;

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pb-3 sm:pb-5">
      {/* Hidden file input for '+' attachment button */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Main Floating Input Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`relative rounded-2xl border transition-all duration-150 ${theme.bgInput} ${theme.border} ${
          isDragOver ? 'border-amber-500 ring-2 ring-amber-500/20' : 'focus-within:border-amber-500/50 focus-within:ring-2 focus-within:ring-amber-500/20'
        } shadow-lg`}
      >
        {/* Attachment preview strip (if image is attached) */}
        {attachedImage && (
          <div className="p-3 pb-0 flex items-center gap-2">
            <div className="relative group inline-block">
              <img
                src={attachedImage.data}
                alt="Attachment preview"
                className="w-16 h-16 rounded-xl object-cover border border-amber-500/30"
              />
              <button
                onClick={() => setAttachedImage(null)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-500 transition-colors shadow-xs"
                title="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="text-xs">
              <p className={`font-medium truncate max-w-[200px] ${theme.textPrimary}`}>
                {attachedImage.name || 'Image attached'}
              </p>
              <p className={`text-[10px] ${theme.textMuted}`}>
                Will be analyzed with Gemini multimodal vision
              </p>
            </div>
          </div>
        )}

        {/* Listening Active Visualizer Banner */}
        {isListening && (
          <div className="mx-3 mt-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-between text-xs text-amber-400 animate-pulse">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-ping" />
              <span className="font-medium">Listening... speak in Hindi, English or Hinglish</span>
            </div>
            <button
              onClick={handleToggleMic}
              className="text-[11px] underline hover:text-amber-300 font-semibold"
            >
              Done
            </button>
          </div>
        )}

        {/* Text Area */}
        <div className="p-3 sm:p-3.5 pb-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputText + (voiceInterim ? (inputText ? ' ' : '') + voiceInterim : '')}
            onChange={(e) => {
              setInputText(e.target.value);
              setVoiceInterim('');
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              isListening
                ? 'Listening to speech...'
                : "Chat with Brok... say hello, ask anything, or type 'generate image of...'"
            }
            className={`w-full resize-none bg-transparent ${theme.textPrimary} placeholder:${theme.textMuted} text-sm sm:text-base leading-relaxed focus:outline-hidden max-h-48 overflow-y-auto`}
          />
        </div>

        {/* Action Controls Bar */}
        <div className="px-3 pb-3 flex items-center justify-between gap-2 select-none">
          {/* Left tools: '+' button & Web Search Pill */}
          <div className="flex items-center gap-1.5">
            {/* '+' button to upload images */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`p-2 rounded-xl transition-colors ${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10`}
              title="Attach image for analysis (+)"
              aria-label="Attach image"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Camera icon button for Google Lens Vision */}
            {onOpenCamera && (
              <button
                type="button"
                onClick={onOpenCamera}
                className={`p-2 rounded-xl transition-colors ${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10`}
                title="Google Lens Camera (Snap & Analyze)"
                aria-label="Google Lens Camera"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}

            {/* Web Search toggle */}
            <button
              type="button"
              onClick={onToggleWebSearch}
              className={`px-2.5 py-1 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all border ${
                webSearchEnabled
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                  : 'text-zinc-400 border-transparent hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              title={webSearchEnabled ? 'Google Web Search is active' : 'Turn on Google Web Search'}
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Search</span>
            </button>
          </div>

          {/* Right tools: Mic button & Send/Stop button */}
          <div className="flex items-center gap-1.5">
            {/* Mic speech recognition button */}
            <button
              type="button"
              onClick={handleToggleMic}
              className={`p-2 rounded-xl transition-all relative ${
                isListening
                  ? 'bg-amber-500 text-white animate-bounce shadow-md shadow-amber-500/30'
                  : `${theme.textSecondary} hover:bg-black/10 dark:hover:bg-white/10`
              }`}
              title={isListening ? 'Stop listening' : 'Speak into mic (Hindi/English)'}
              aria-label="Voice input"
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Send or Stop button */}
            {isGenerating ? (
              <button
                type="button"
                onClick={onStopGeneration}
                className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white transition-colors shadow-xs"
                title="Stop generation"
                aria-label="Stop generation"
              >
                <Square className="w-4 h-4 fill-white" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className={`p-2 rounded-xl transition-all shadow-xs ${
                  canSend
                    ? 'bg-amber-600 hover:bg-amber-500 text-white cursor-pointer hover:scale-105 active:scale-95'
                    : 'bg-zinc-700/30 text-zinc-500 cursor-not-allowed'
                }`}
                title="Send message (Enter)"
                aria-label="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Subtle footer credit */}
      <div className="mt-2 text-center text-[11px] text-zinc-500 dark:text-zinc-500 select-none">
        BROK AI can make mistakes. Verify important info. Made by Sir Sanyam Harshwal.
      </div>
    </div>
  );
};
