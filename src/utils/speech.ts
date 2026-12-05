// Speech recognition and Text-To-Speech engine with Gemini TTS and Web Speech fallback

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

let activeAudio: HTMLAudioElement | null = null;
let currentPlayingId: string | null = null;
let onPlaybackEndCallback: (() => void) | null = null;

export function stopSpeaking(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (onPlaybackEndCallback) {
    onPlaybackEndCallback();
    onPlaybackEndCallback = null;
  }
  currentPlayingId = null;
}

export function isSpeakingMessage(id: string): boolean {
  return currentPlayingId === id;
}

export async function speakText(
  text: string,
  messageId: string,
  options: {
    voice?: string;
    lang?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err: any) => void;
  } = {}
): Promise<void> {
  // If already speaking this message, stop
  if (currentPlayingId === messageId) {
    stopSpeaking();
    return;
  }

  // Stop any ongoing speech
  stopSpeaking();
  currentPlayingId = messageId;
  onPlaybackEndCallback = options.onEnd || null;
  options.onStart?.();

  // 1. Try Gemini official server TTS first
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: options.voice || 'Fenrir',
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.audioUrl) {
        const audio = new Audio(data.audioUrl);
        activeAudio = audio;

        audio.onended = () => {
          stopSpeaking();
        };

        audio.onerror = () => {
          fallbackBrowserSpeech(text, options);
        };

        await audio.play();
        return;
      }
    }
  } catch (e) {
    console.warn('Gemini server TTS unavailable, falling back to Web Speech API:', e);
  }

  // 2. Fallback to browser Web Speech Synthesis
  fallbackBrowserSpeech(text, options);
}

function fallbackBrowserSpeech(
  text: string,
  options: {
    lang?: string;
    onEnd?: () => void;
    onError?: (err: any) => void;
  }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Web Speech Synthesis not supported in this browser.');
    options.onError?.('Voice output is not supported in this browser.');
    stopSpeaking();
    return;
  }

  window.speechSynthesis.cancel();

  // Strip markdown, code blocks, and special formatting for clean speech
  const cleanText = text
    .replace(/```[\s\S]*?```/g, 'Code block omitted.')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_#~>[\]]/g, '')
    .trim();

  if (!cleanText) {
    stopSpeaking();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.rate = 1.0;
  utterance.pitch = 0.95; // Slightly lower pitch for a natural male voice tone

  const voices = window.speechSynthesis.getVoices();

  // Try to find a male voice or language matching voice
  const isHindi = /[\u0900-\u097F]/.test(cleanText);
  let selectedVoice = null;

  if (isHindi) {
    selectedVoice =
      voices.find((v) => v.lang.includes('hi') && (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('hindi'))) ||
      voices.find((v) => v.lang.includes('hi'));
  }

  if (!selectedVoice) {
    selectedVoice =
      voices.find((v) => (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('guy') || v.name.toLowerCase().includes('george')) && v.lang.startsWith('en')) ||
      voices.find((v) => v.lang.startsWith('en-IN')) ||
      voices.find((v) => v.lang.startsWith('en'));
  }

  if (selectedVoice) {
    utterance.voice = selectedVoice;
  }

  utterance.onend = () => {
    stopSpeaking();
  };

  utterance.onerror = (e) => {
    console.warn('Speech synthesis error:', e);
    stopSpeaking();
  };

  window.speechSynthesis.speak(utterance);
}

// Speech Recognition helper
export class SpeechRecognizer {
  private recognition: SpeechRecognitionInstance | null = null;
  public isListening = false;
  private onResultCb: ((text: string, isFinal: boolean) => void) | null = null;
  private onErrorCb: ((err: string) => void) | null = null;
  private onEndCb: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        this.recognition = new SpeechRec();
        if (this.recognition) {
          this.recognition.continuous = true;
          this.recognition.interimResults = true;
          this.recognition.lang = 'en-IN'; // Works well for Hinglish and English
        }
      }
    }
  }

  public isSupported(): boolean {
    return this.recognition !== null;
  }

  public setLanguage(lang: string): void {
    if (this.recognition) {
      if (lang === 'hi-IN' || lang === 'hindi') {
        this.recognition.lang = 'hi-IN';
      } else if (lang === 'en-US') {
        this.recognition.lang = 'en-US';
      } else {
        // Auto / Hinglish default
        this.recognition.lang = 'en-IN';
      }
    }
  }

  public start(
    onResult: (text: string, isFinal: boolean) => void,
    onError?: (err: string) => void,
    onEnd?: () => void
  ): boolean {
    if (!this.recognition) return false;

    this.onResultCb = onResult;
    this.onErrorCb = onError || null;
    this.onEndCb = onEnd || null;

    try {
      this.recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        const text = finalTranscript || interimTranscript;
        const isFinal = Boolean(finalTranscript);
        if (text && this.onResultCb) {
          this.onResultCb(text, isFinal);
        }
      };

      this.recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error !== 'no-speech' && this.onErrorCb) {
          this.onErrorCb(event.error || 'Speech recognition failed.');
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (this.onEndCb) {
          this.onEndCb();
        }
      };

      this.recognition.start();
      this.isListening = true;
      return true;
    } catch (e: any) {
      console.warn('Could not start recognition:', e);
      return false;
    }
  }

  public stop(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Error stopping speech recognition:', e);
      }
    }
    this.isListening = false;
  }
}
