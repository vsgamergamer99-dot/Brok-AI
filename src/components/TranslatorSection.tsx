import React, { useState, useEffect, useRef } from 'react';
import {
  Languages,
  ArrowRightLeft,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Upload,
  Camera,
  RotateCcw,
  Sparkles,
  History,
  Trash2,
  Loader2,
  X,
  Play,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { TranslationItem } from '../types';
import { speakText, stopSpeaking, SpeechRecognizer } from '../utils/speech';

interface TranslatorSectionProps {
  theme: ThemeColors;
  onBackToChat?: () => void;
  voiceName?: string;
}

// 100+ supported languages catalog
const POPULAR_LANGUAGES = [
  { code: 'auto', name: 'Auto Detect' },
  { code: 'hi', name: 'Hindi (हिन्दी)' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish (Español)' },
  { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' },
  { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'zh', name: 'Chinese (中文)' },
  { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ru', name: 'Russian (Русский)' },
  { code: 'pt', name: 'Portuguese (Português)' },
  { code: 'it', name: 'Italian (Italiano)' },
  { code: 'ko', name: 'Korean (한국어)' },
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'ta', name: 'Tamil (தமிழ்)' },
  { code: 'te', name: 'Telugu (తెలుగు)' },
  { code: 'mr', name: 'Marathi (मराठी)' },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)' },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'ur', name: 'Urdu (اردو)' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml', name: 'Malayalam (മലയാളം)' },
  { code: 'tr', name: 'Turkish (Türkçe)' },
  { code: 'vi', name: 'Vietnamese (Tiếng Việt)' },
  { code: 'th', name: 'Thai (ไทย)' },
  { code: 'id', name: 'Indonesian' },
  { code: 'nl', name: 'Dutch (Nederlands)' },
  { code: 'pl', name: 'Polish (Polski)' },
  { code: 'sv', name: 'Swedish (Svenska)' },
  { code: 'fa', name: 'Persian (فارسی)' },
  { code: 'he', name: 'Hebrew (עברית)' },
  { code: 'el', name: 'Greek (Ελληνικά)' },
  { code: 'la', name: 'Latin' },
  { code: 'sa', name: 'Sanskrit (संस्कृतम्)' },
];

const STORAGE_TRANSLATION_HISTORY_KEY = 'brok_ai_translation_history';

export const TranslatorSection: React.FC<TranslatorSectionProps> = ({
  theme,
  onBackToChat,
  voiceName = 'Fenrir',
}) => {
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('hi');
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeakingResult, setIsSpeakingResult] = useState(false);
  const [history, setHistory] = useState<TranslationItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);

  // Load history from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TRANSLATION_HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch (e) {
      console.warn('Could not load translation history:', e);
    }

    recognizerRef.current = new SpeechRecognizer();

    return () => {
      stopSpeaking();
      recognizerRef.current?.stop();
    };
  }, []);

  // Save history
  const saveToHistory = (item: TranslationItem) => {
    const updated = [item, ...history.filter((h) => h.id !== item.id)].slice(0, 30);
    setHistory(updated);
    try {
      localStorage.setItem(STORAGE_TRANSLATION_HISTORY_KEY, JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not save translation history:', e);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_TRANSLATION_HISTORY_KEY);
    } catch {}
  };

  // Perform Translation
  const handleTranslate = async (textToTranslate?: string) => {
    const text = (textToTranslate !== undefined ? textToTranslate : sourceText).trim();
    if (!text) return;

    setIsTranslating(true);
    stopSpeaking();
    setIsSpeakingResult(false);

    const sLangObj = POPULAR_LANGUAGES.find((l) => l.code === sourceLang);
    const tLangObj = POPULAR_LANGUAGES.find((l) => l.code === targetLang);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          sourceLang: sLangObj ? sLangObj.name : sourceLang,
          targetLang: tLangObj ? tLangObj.name : targetLang,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setTranslatedText(data.translatedText);
        setDetectedLang(data.detectedSourceLanguage || '');
        setPronunciation(data.pronunciation || '');

        saveToHistory({
          id: `trans-${Date.now()}`,
          sourceText: text,
          translatedText: data.translatedText,
          sourceLang: data.detectedSourceLanguage || sourceLang,
          targetLang: tLangObj ? tLangObj.name : targetLang,
          pronunciation: data.pronunciation,
          notes: data.notes,
          timestamp: Date.now(),
        });
      } else {
        setTranslatedText('Translation failed. Please try again.');
      }
    } catch (err: any) {
      console.error('Translation error:', err);
      setTranslatedText('Network failure communicating with translation brain.');
    } finally {
      setIsTranslating(false);
    }
  };

  // Swap languages
  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') {
      setSourceLang(targetLang);
      setTargetLang('en');
    } else {
      const temp = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(temp);
    }
    const tempText = sourceText;
    setSourceText(translatedText);
    setTranslatedText(tempText);
  };

  // Voice Speech-To-Text input
  const handleToggleVoiceInput = () => {
    if (!recognizerRef.current || !recognizerRef.current.isSupported()) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognizerRef.current.stop();
      setIsListening(false);
    } else {
      recognizerRef.current.setLanguage(sourceLang === 'hi' ? 'hi-IN' : 'en-IN');
      const started = recognizerRef.current.start(
        (transcript, isFinal) => {
          setSourceText((prev) => (isFinal ? (prev ? prev + ' ' : '') + transcript : transcript));
          if (isFinal) {
            handleTranslate(transcript);
          }
        },
        () => setIsListening(false),
        () => setIsListening(false)
      );
      if (started) setIsListening(true);
    }
  };

  // Text-To-Speech for translated output
  const handleSpeakOutput = (textToSpeak: string) => {
    if (isSpeakingResult) {
      stopSpeaking();
      setIsSpeakingResult(false);
    } else {
      speakText(textToSpeak, `trans-out-${Date.now()}`, {
        voice: voiceName,
        onStart: () => setIsSpeakingResult(true),
        onEnd: () => setIsSpeakingResult(false),
        onError: () => setIsSpeakingResult(false),
      });
    }
  };

  // Image text translation
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setIsTranslating(true);
      try {
        const res = await fetch('/api/vision/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType: file.type || 'image/jpeg',
            task: 'ocr',
          }),
        });
        const data = await res.json();
        if (data.success && data.analysis) {
          setSourceText(data.analysis);
          handleTranslate(data.analysis);
        }
      } catch (err) {
        console.warn('Image OCR error:', err);
      } finally {
        setIsTranslating(false);
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopy = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex-1 flex flex-col h-full overflow-hidden ${theme.bgMain} relative`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Top Header */}
      <div className={`p-3 sm:p-4 border-b ${theme.border} ${theme.bgCard} flex items-center justify-between gap-3 shrink-0`}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-xs">
            <Languages className="w-4 h-4" />
          </div>
          <div>
            <h2 className={`text-sm sm:text-base font-bold tracking-tight ${theme.textPrimary}`}>
              Brok AI Advanced Translator
            </h2>
            <p className={`text-[11px] ${theme.textMuted}`}>
              100+ Languages • Speech-to-Speech • Image OCR Translation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${
              showHistory
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-black/5 dark:bg-white/5 border-inherit text-zinc-300 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          {onBackToChat && (
            <button
              onClick={onBackToChat}
              className={`p-1.5 rounded-xl border border-inherit ${theme.textMuted} hover:${theme.textPrimary}`}
              title="Return to Chat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Language Selector Bar with Swap Button */}
      <div className={`p-3 px-4 ${theme.bgSidebar} border-b ${theme.border} flex items-center justify-center gap-3 shrink-0`}>
        {/* Source Language */}
        <select
          value={sourceLang}
          onChange={(e) => setSourceLang(e.target.value)}
          className={`flex-1 max-w-[220px] p-2 rounded-xl text-xs font-semibold border ${theme.border} bg-black/5 dark:bg-zinc-800 ${theme.textPrimary} cursor-pointer focus:ring-1 focus:ring-emerald-500`}
        >
          {POPULAR_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>

        {/* Swap Button */}
        <button
          onClick={handleSwapLanguages}
          className="p-2 rounded-xl border border-inherit bg-black/5 dark:bg-white/5 hover:bg-emerald-500/20 text-zinc-300 hover:text-emerald-400 transition-colors shadow-xs"
          title="Swap Languages"
        >
          <ArrowRightLeft className="w-4 h-4" />
        </button>

        {/* Target Language */}
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          className={`flex-1 max-w-[220px] p-2 rounded-xl text-xs font-semibold border ${theme.border} bg-black/5 dark:bg-zinc-800 ${theme.textPrimary} cursor-pointer focus:ring-1 focus:ring-emerald-500`}
        >
          {POPULAR_LANGUAGES.filter((l) => l.code !== 'auto').map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      {/* Main Translation Cards Area */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col md:flex-row gap-4">
        {/* Source Box */}
        <div className={`flex-1 rounded-2xl border ${theme.border} ${theme.bgCard} p-4 flex flex-col justify-between shadow-md min-h-[220px]`}>
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-inherit text-xs text-zinc-400">
              <span className="font-semibold uppercase tracking-wider">
                Original Text {detectedLang && `(${detectedLang})`}
              </span>
              {sourceText && (
                <button
                  onClick={() => {
                    setSourceText('');
                    setTranslatedText('');
                  }}
                  className="hover:text-red-400"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              rows={6}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Type or paste sentences or paragraphs here to translate..."
              className={`w-full flex-1 resize-none bg-transparent ${theme.textPrimary} placeholder:${theme.textMuted} text-sm sm:text-base leading-relaxed focus:outline-hidden`}
            />
          </div>

          {/* Source Box Toolbar */}
          <div className="pt-3 border-t border-inherit flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleToggleVoiceInput}
                className={`p-2 rounded-xl transition-all ${
                  isListening ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-black/10 dark:hover:bg-white/10 text-zinc-400 hover:text-white'
                }`}
                title={isListening ? 'Stop listening' : 'Voice input (Speech to Text)'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Translate text from image (OCR)"
              >
                <Upload className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => handleTranslate()}
              disabled={!sourceText.trim() || isTranslating}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              {isTranslating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Translate</span>
            </button>
          </div>
        </div>

        {/* Target Translation Box */}
        <div className={`flex-1 rounded-2xl border ${theme.border} ${theme.bgCard} p-4 flex flex-col justify-between shadow-md min-h-[220px]`}>
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-inherit text-xs text-zinc-400">
              <span className="font-semibold uppercase tracking-wider text-emerald-400">
                Translation
              </span>
              {translatedText && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleSpeakOutput(translatedText)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isSpeakingResult ? 'text-emerald-400 bg-emerald-500/20' : 'hover:text-white'
                    }`}
                    title={isSpeakingResult ? 'Stop speaking' : 'Listen with natural male voice'}
                  >
                    {isSpeakingResult ? <VolumeX className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <button
                    onClick={handleCopy}
                    className="p-1.5 rounded-lg hover:text-white transition-colors"
                    title="Copy translation"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            {isTranslating ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 py-8">
                <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
                <p className={`text-xs ${theme.textSecondary}`}>Translating with Gemini intelligence...</p>
              </div>
            ) : translatedText ? (
              <div className="space-y-2">
                <div className={`text-sm sm:text-base leading-relaxed ${theme.textPrimary} whitespace-pre-wrap`}>
                  {translatedText}
                </div>
                {pronunciation && (
                  <p className="text-xs text-zinc-400 italic">
                    Pronunciation: {pronunciation}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-zinc-500 italic">
                Translation will appear here in real-time.
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-inherit text-[11px] text-zinc-500 flex items-center justify-between">
            <span>Nuanced Gemini Multilingual Brain</span>
            {translatedText && (
              <span className="text-emerald-400 font-semibold text-[10px] uppercase">
                Ready to speak & copy
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Translation History Drawer / Panel */}
      {showHistory && (
        <div className={`border-t ${theme.border} ${theme.bgSidebar} max-h-56 overflow-y-auto p-4 shrink-0`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-inherit">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textPrimary}`}>
              Recent Translation History ({history.length})
            </span>
            {history.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="text-[11px] text-red-400 hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-zinc-500 py-3 text-center">No translation history yet.</p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSourceText(item.sourceText);
                    setTranslatedText(item.translatedText);
                    setPronunciation(item.pronunciation || '');
                  }}
                  className={`p-2.5 rounded-xl border border-inherit ${theme.bgCard} cursor-pointer hover:border-emerald-500/40 flex items-start justify-between gap-3 text-xs`}
                >
                  <div className="min-w-0 flex-1">
                    <p className={`font-medium truncate ${theme.textPrimary}`}>{item.sourceText}</p>
                    <p className="text-emerald-400 truncate mt-0.5">{item.translatedText}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeakOutput(item.translatedText);
                    }}
                    className="p-1 rounded-md text-zinc-400 hover:text-white"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
