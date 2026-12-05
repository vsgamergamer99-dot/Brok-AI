import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  Scan,
  Type,
  Languages,
  Calculator,
  FileText,
  HelpCircle,
  Copy,
  Check,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  Loader2,
  RefreshCw,
  Video,
  VideoOff,
  Image as ImageIcon,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { speakText, stopSpeaking } from '../utils/speech';

interface GoogleLensSectionProps {
  theme: ThemeColors;
  onBackToChat?: () => void;
  voiceName?: string;
}

type LensTask = 'general' | 'ocr' | 'translate' | 'math' | 'document' | 'ask';

export const GoogleLensSection: React.FC<GoogleLensSectionProps> = ({
  theme,
  onBackToChat,
  voiceName = 'Fenrir',
}) => {
  const [activeTask, setActiveTask] = useState<LensTask>('general');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState('image/jpeg');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraPermissionGranted, setCameraPermissionGranted] = useState(false);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('English & Hindi');
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Stop camera when unmounting
  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
    };
  }, []);

  // Camera Management
  const requestCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraPermissionGranted(true);
      setIsCameraActive(true);
      setShowPermissionPrompt(false);
    } catch (err: any) {
      console.warn('Camera access denied or error:', err);
      alert('Camera access denied or unavailable. You can still upload images from your device.');
      setIsCameraActive(false);
      setShowPermissionPrompt(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setSelectedImage(dataUrl);
    setImageMime('image/jpeg');
    stopCamera();

    // Trigger analysis immediately
    runAnalysis(dataUrl, 'image/jpeg', activeTask);
  };

  // Image Upload File Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setSelectedImage(dataUrl);
      setImageMime(file.type || 'image/jpeg');
      runAnalysis(dataUrl, file.type || 'image/jpeg', activeTask);
    };
    reader.readAsDataURL(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Send image to Gemini Vision API
  const runAnalysis = async (
    imgBase64: string,
    mime: string,
    task: LensTask,
    customQ?: string
  ) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    stopSpeaking();
    setIsSpeaking(false);

    try {
      const res = await fetch('/api/vision/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgBase64,
          mimeType: mime,
          task,
          question: customQ || customQuestion,
          targetLang: targetLanguage,
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setAnalysisResult(data.analysis);
      } else {
        setAnalysisResult(data.error || 'Failed to analyze the image. Please try another shot.');
      }
    } catch (err: any) {
      console.error('Vision analysis error:', err);
      setAnalysisResult('Network failure communicating with Gemini Vision brain.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyResult = () => {
    if (!analysisResult) return;
    navigator.clipboard.writeText(analysisResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleSpeech = () => {
    if (!analysisResult) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      speakText(analysisResult, 'lens-result', {
        voice: voiceName,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };

  return (
    <div className={`flex-1 flex flex-col h-full overflow-hidden ${theme.bgMain} relative`}>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Camera Permission Modal */}
      {showPermissionPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className={`max-w-md w-full p-6 rounded-2xl border ${theme.border} ${theme.bgCard} shadow-2xl space-y-4 text-center`}>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 mx-auto flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${theme.textPrimary}`}>
                Allow Camera Access for AI Lens?
              </h3>
              <p className={`text-xs mt-1 ${theme.textSecondary}`}>
                Brok AI Lens uses your device camera in real-time to identify objects, translate text, and scan math equations. Your video stream stays private and is never stored.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={requestCameraPermission}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-xs"
              >
                Allow Camera
              </button>
              <button
                onClick={() => setShowPermissionPrompt(false)}
                className="px-4 py-2.5 rounded-xl border border-inherit text-zinc-400 hover:text-white text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <div className={`p-3 sm:p-4 border-b ${theme.border} ${theme.bgCard} flex items-center justify-between gap-3 shrink-0`}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 text-white flex items-center justify-center shadow-xs">
            <Scan className="w-4 h-4" />
          </div>
          <div>
            <h2 className={`text-sm sm:text-base font-bold tracking-tight ${theme.textPrimary}`}>
              Google Lens Visual AI
            </h2>
            <p className={`text-[11px] ${theme.textMuted}`}>
              Object Recognition • OCR Text Reader • Math Solver • Document Extractor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Visual Modes Selector */}
      <div className={`p-2.5 px-4 ${theme.bgSidebar} border-b ${theme.border} flex items-center gap-2 overflow-x-auto select-none shrink-0`}>
        {[
          { id: 'general' as LensTask, label: 'Identify Object', icon: <Scan className="w-3.5 h-3.5" /> },
          { id: 'ocr' as LensTask, label: 'Read Text (OCR)', icon: <Type className="w-3.5 h-3.5" /> },
          { id: 'translate' as LensTask, label: 'Translate Image', icon: <Languages className="w-3.5 h-3.5" /> },
          { id: 'math' as LensTask, label: 'Solve Math', icon: <Calculator className="w-3.5 h-3.5" /> },
          { id: 'document' as LensTask, label: 'Scan Document', icon: <FileText className="w-3.5 h-3.5" /> },
          { id: 'ask' as LensTask, label: 'Ask Question', icon: <HelpCircle className="w-3.5 h-3.5" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTask(tab.id);
              if (selectedImage) {
                runAnalysis(selectedImage, imageMime, tab.id);
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
              activeTask === tab.id
                ? 'bg-amber-600 text-white border-amber-500 shadow-xs'
                : 'bg-black/5 dark:bg-white/5 border-inherit text-zinc-300 hover:text-white'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Main Content Area: Split View (Camera/Image Viewport & Results) */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col lg:flex-row gap-4">
        {/* Left Column: Camera / Image Capture Box */}
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          <div
            className={`relative rounded-2xl border ${theme.border} bg-black/30 overflow-hidden flex flex-col items-center justify-center min-h-[300px] sm:min-h-[360px] aspect-4/3`}
          >
            {isCameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-4 z-10">
                  <button
                    onClick={handleCaptureSnapshot}
                    className="w-16 h-16 rounded-full bg-white text-zinc-900 border-4 border-amber-500 flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-transform"
                    title="Capture photo to analyze"
                  >
                    <div className="w-12 h-12 rounded-full bg-amber-500" />
                  </button>
                  <button
                    onClick={stopCamera}
                    className="p-3 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                    title="Stop Camera"
                  >
                    <VideoOff className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : selectedImage ? (
              <div className="relative w-full h-full flex items-center justify-center p-2">
                <img
                  src={selectedImage}
                  alt="Selected for analysis"
                  className="max-h-[360px] max-w-full rounded-xl object-contain shadow-md"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setSelectedImage(null);
                      setAnalysisResult(null);
                    }}
                    className="p-1.5 rounded-lg bg-black/70 text-white hover:bg-red-600 transition-colors"
                    title="Remove Image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center space-y-4 max-w-sm">
                <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-500 mx-auto flex items-center justify-center shadow-inner">
                  <Scan className="w-8 h-8" />
                </div>
                <div>
                  <h3 className={`text-base font-semibold ${theme.textPrimary}`}>
                    Point, Capture, or Upload
                  </h3>
                  <p className={`text-xs mt-1 ${theme.textSecondary}`}>
                    Snap a photo of any object, text, handwritten equation, animal, plant, or document to analyze with Brok AI Lens.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Capture Controls Toolbar */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (cameraPermissionGranted) {
                  requestCameraPermission();
                } else {
                  setShowPermissionPrompt(true);
                }
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>{isCameraActive ? 'Capture View' : 'Use Camera'}</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 py-2.5 px-4 rounded-xl border border-inherit bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Image</span>
            </button>
          </div>

          {/* Custom Question input (when Ask mode is selected) */}
          {activeTask === 'ask' && (
            <div className="flex gap-2">
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder="Ask anything about this image (e.g. What model car is this?)..."
                className={`flex-1 px-3 py-2 rounded-xl text-xs bg-black/5 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
              />
              <button
                onClick={() => {
                  if (selectedImage) runAnalysis(selectedImage, imageMime, 'ask', customQuestion);
                }}
                disabled={!selectedImage || !customQuestion.trim() || isAnalyzing}
                className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                Ask
              </button>
            </div>
          )}

          {/* Target language selector for visual translation */}
          {activeTask === 'translate' && (
            <div className="flex items-center gap-2 text-xs">
              <span className={theme.textMuted}>Translate To:</span>
              <select
                value={targetLanguage}
                onChange={(e) => {
                  setTargetLanguage(e.target.value);
                  if (selectedImage) runAnalysis(selectedImage, imageMime, 'translate');
                }}
                className={`p-1.5 rounded-lg border ${theme.border} bg-black/5 dark:bg-zinc-800 ${theme.textPrimary}`}
              >
                <option value="English & Hindi">English & Hindi</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish (Español)</option>
                <option value="French">French (Français)</option>
                <option value="German">German (Deutsch)</option>
                <option value="Japanese">Japanese (日本語)</option>
              </select>
            </div>
          )}
        </div>

        {/* Right Column: AI Lens Analysis Output */}
        <div
          className={`flex-1 rounded-2xl border ${theme.border} ${theme.bgCard} p-4 sm:p-5 flex flex-col justify-between shadow-lg overflow-hidden min-h-[300px]`}
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-inherit mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span className={`text-xs font-bold uppercase tracking-wider ${theme.textPrimary}`}>
                  Visual Intelligence Insights
                </span>
              </div>

              {analysisResult && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleToggleSpeech}
                    className={`p-1.5 rounded-lg text-xs transition-colors flex items-center gap-1 ${
                      isSpeaking ? 'text-amber-400 bg-amber-500/20' : 'text-zinc-400 hover:text-white'
                    }`}
                    title={isSpeaking ? 'Stop speaking' : 'Speak result aloud'}
                  >
                    {isSpeaking ? <VolumeX className="w-3.5 h-3.5 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={handleCopyResult}
                    className="p-1.5 rounded-lg text-xs text-zinc-400 hover:text-white transition-colors"
                    title="Copy text"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>

            {/* Analysis Result Text or Loader */}
            {isAnalyzing ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                <p className={`text-xs font-medium ${theme.textPrimary}`}>
                  Brok AI is processing visual elements...
                </p>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Recognizing features, OCR structures, and mathematical proofs
                </p>
              </div>
            ) : analysisResult ? (
              <div className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${theme.textPrimary} max-h-[460px] overflow-y-auto pr-1`}>
                {analysisResult}
              </div>
            ) : (
              <div className="py-16 text-center text-zinc-500 space-y-2">
                <p className="text-xs">Select or snap an image on the left to see instant visual insights.</p>
                <p className="text-[11px] text-zinc-400">
                  Supports plants, animals, objects, landmarks, math problems, and documents.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-inherit text-[11px] text-zinc-500 flex items-center justify-between">
            <span>Powered by Gemini Multimodal Vision</span>
            {selectedImage && !isAnalyzing && (
              <button
                onClick={() => runAnalysis(selectedImage, imageMime, activeTask)}
                className="text-amber-500 hover:underline flex items-center gap-1 font-semibold"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Re-analyze</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
