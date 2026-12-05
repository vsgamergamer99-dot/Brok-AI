import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Loader2,
  ArrowRight,
  Languages,
  RotateCcw,
  Square,
  MessageSquare,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { SpeechRecognizer, speakText, stopSpeaking } from '../utils/speech';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeColors;
  voiceName: string;
  speechLanguage: string;
  onSendVoiceMessage: (text: string) => Promise<string>;
  isStandaloneView?: boolean;
}

interface VoiceTurn {
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  theme,
  voiceName,
  speechLanguage,
  onSendVoiceMessage,
  isStandaloneView = false,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastAnswer, setLastAnswer] = useState('');
  const [statusMessage, setStatusMessage] = useState('Tap the microphone to speak');
  const [selectedLang, setSelectedLang] = useState(speechLanguage || 'auto');
  const [sessionTurns, setSessionTurns] = useState<VoiceTurn[]>([]);

  const recognizerRef = useRef<SpeechRecognizer | null>(null);

  useEffect(() => {
    if (isOpen) {
      recognizerRef.current = new SpeechRecognizer();
      recognizerRef.current.setLanguage(selectedLang);
      startListening();
    } else {
      stopSpeaking();
      recognizerRef.current?.stop();
      setIsListening(false);
      setIsSpeaking(false);
      setIsThinking(false);
    }

    return () => {
      stopSpeaking();
      recognizerRef.current?.stop();
    };
  }, [isOpen, selectedLang]);

  // Voice interruption & Start listening
  const startListening = () => {
    // Interruption support: stop any ongoing TTS speech immediately
    stopSpeaking();
    setIsSpeaking(false);

    if (!recognizerRef.current || !recognizerRef.current.isSupported()) {
      setStatusMessage('Speech recognition is not supported in this browser.');
      return;
    }

    setTranscript('');
    setStatusMessage('Listening... Speak in Hindi, English, or Hinglish');

    const started = recognizerRef.current.start(
      (text, isFinal) => {
        setTranscript(text);
        if (isFinal) {
          handleVoiceInput(text);
        }
      },
      (error) => {
        console.warn('Speech recognition error:', error);
        setStatusMessage('Could not hear voice. Tap mic to retry.');
        setIsListening(false);
      },
      () => {
        setIsListening(false);
      }
    );

    if (started) {
      setIsListening(true);
    }
  };

  const handleVoiceInput = async (spokenText: string) => {
    if (!spokenText.trim()) return;

    recognizerRef.current?.stop();
    setIsListening(false);
    setIsThinking(true);
    setStatusMessage('Brok AI is thinking...');

    // Save to multi-turn session context
    const userTurn: VoiceTurn = { role: 'user', text: spokenText, timestamp: Date.now() };
    setSessionTurns((prev) => [...prev, userTurn]);

    try {
      const responseText = await onSendVoiceMessage(spokenText);
      setIsThinking(false);
      setLastAnswer(responseText);
      setStatusMessage('Brok AI is speaking...');

      const asstTurn: VoiceTurn = { role: 'assistant', text: responseText, timestamp: Date.now() };
      setSessionTurns((prev) => [...prev, asstTurn]);

      // Speak response aloud automatically with natural Gemini male voice
      setIsSpeaking(true);
      await speakText(responseText, `voice-${Date.now()}`, {
        voice: voiceName,
        onStart: () => setIsSpeaking(true),
        onEnd: () => {
          setIsSpeaking(false);
          setStatusMessage('Tap mic or speak to reply');
          // Auto-resume listening for continuous conversation mode
          startListening();
        },
        onError: () => {
          setIsSpeaking(false);
          setStatusMessage('Tap mic to talk');
        },
      });
    } catch (err: any) {
      setIsThinking(false);
      setStatusMessage('Error getting response. Tap mic to try again.');
    }
  };

  // Toggle or interrupt speech
  const toggleMic = () => {
    if (isSpeaking) {
      // Voice interruption: immediately cut off speech and start listening
      stopSpeaking();
      setIsSpeaking(false);
      startListening();
      return;
    }

    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      setStatusMessage('Listening paused. Tap mic to start');
    } else {
      startListening();
    }
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setIsSpeaking(false);
    setStatusMessage('Voice muted. Tap mic to continue');
  };

  if (!isOpen) return null;

  return (
    <div
      className={
        isStandaloneView
          ? `flex-1 flex flex-col items-center justify-center p-4 sm:p-8 ${theme.bgMain} relative overflow-y-auto`
          : 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200'
      }
    >
      <div
        className={`w-full max-w-xl rounded-3xl border ${theme.border} ${theme.bgCard} shadow-2xl flex flex-col items-center p-6 sm:p-8 text-center relative overflow-hidden`}
      >
        {/* Close Button */}
        {!isStandaloneView && (
          <button
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Brand header */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-md">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className={`font-bold tracking-tight text-base ${theme.textPrimary}`}>
            BROK AI Voice Assistant
          </span>
        </div>
        <p className={`text-xs ${theme.textMuted} mb-4`}>
          Natural Male Voice • Hindi & English Speech • Continuous Conversational AI
        </p>

        {/* Language selector chips */}
        <div className="flex items-center gap-1.5 mb-4 p-1 rounded-xl bg-black/10 dark:bg-white/5 border border-inherit text-xs select-none">
          {[
            { id: 'auto', label: 'Auto (Hinglish/EN)' },
            { id: 'hi-IN', label: 'Hindi (हिन्दी)' },
            { id: 'en-US', label: 'English' },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => setSelectedLang(l.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                selectedLang === l.id
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Animated Audio Visualizer Orb */}
        <div className="relative my-4 flex items-center justify-center">
          {/* Pulsing Outer Rings */}
          {(isListening || isSpeaking) && (
            <>
              <div className="absolute w-48 h-48 rounded-full bg-amber-500/10 animate-ping" />
              <div className="absolute w-40 h-40 rounded-full bg-amber-500/20 animate-pulse" />
            </>
          )}

          {/* Center Orb */}
          <button
            onClick={toggleMic}
            className={`relative z-10 w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 ${
              isListening
                ? 'bg-gradient-to-tr from-amber-600 to-amber-500 text-white scale-110 shadow-amber-500/40'
                : isSpeaking
                ? 'bg-gradient-to-tr from-blue-600 to-cyan-500 text-white shadow-blue-500/40 hover:brightness-110'
                : isThinking
                ? 'bg-zinc-800 text-amber-400'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
            }`}
            title={isSpeaking ? 'Click to interrupt & speak' : isListening ? 'Click to pause mic' : 'Click to talk'}
          >
            {isThinking ? (
              <Loader2 className="w-10 h-10 animate-spin" />
            ) : isSpeaking ? (
              <Volume2 className="w-10 h-10 animate-pulse" />
            ) : isListening ? (
              <Mic className="w-10 h-10 animate-pulse" />
            ) : (
              <Mic className="w-10 h-10" />
            )}
          </button>
        </div>

        {/* Dancing Frequency Bars (when listening or speaking) */}
        {(isListening || isSpeaking) && (
          <div className="flex items-center gap-1.5 h-8 my-2">
            {[40, 75, 55, 90, 60, 85, 45, 95, 65, 50].map((h, i) => (
              <div
                key={i}
                className={`w-1 rounded-full animate-pulse ${isSpeaking ? 'bg-blue-400' : 'bg-amber-500'}`}
                style={{
                  height: `${(isSpeaking ? h * 0.8 : h * 0.6) + 15}%`,
                  animationDuration: `${0.4 + (i % 4) * 0.15}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Status text */}
        <p className="text-xs font-semibold text-amber-500 dark:text-amber-400 mt-1 uppercase tracking-wider">
          {statusMessage}
        </p>

        {/* Live Transcript / Speech Box */}
        <div className="w-full mt-4 p-3.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-inherit min-h-[75px] max-h-40 overflow-y-auto text-left space-y-2">
          {transcript ? (
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase">You:</span>
              <p className={`text-xs sm:text-sm font-medium mt-0.5 ${theme.textPrimary}`}>
                "{transcript}"
              </p>
            </div>
          ) : lastAnswer ? (
            <div>
              <span className="text-[10px] font-bold text-amber-500 uppercase">Brok AI:</span>
              <p className={`text-xs sm:text-sm mt-0.5 ${theme.textSecondary}`}>
                {lastAnswer}
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 text-center italic py-2">
              Speak naturally like a friend (e.g. "Hey Brok, how are you?" or "What are you doing?").
            </p>
          )}
        </div>

        {/* Voice Controls Action Bar */}
        <div className="flex items-center gap-3 mt-5 flex-wrap justify-center">
          <button
            onClick={toggleMic}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 ${
              isListening
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs'
            }`}
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isListening ? 'Stop Listening' : 'Start Talking'}</span>
          </button>

          {isSpeaking && (
            <button
              onClick={handleStopSpeaking}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Stop speaking"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>Stop Voice</span>
            </button>
          )}
        </div>

        {/* Conversation Context Turns Counter */}
        {sessionTurns.length > 0 && (
          <p className="text-[10px] text-zinc-500 mt-4">
            Session Memory: {sessionTurns.length} turns remembered in context
          </p>
        )}
      </div>
    </div>
  );
};
