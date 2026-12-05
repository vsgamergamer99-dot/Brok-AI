import React from 'react';
import { X, Download, Copy, Check, Sparkles } from 'lucide-react';
import { ThemeColors } from '../utils/theme';

interface ImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string | null;
  prompt: string;
  theme: ThemeColors;
}

export const ImageModal: React.FC<ImageModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  prompt,
  theme,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !imageUrl) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `brok-ai-${prompt.slice(0, 24).replace(/[^a-z0-9]/gi, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-w-4xl w-full max-h-[92vh] flex flex-col rounded-2xl overflow-hidden border ${theme.border} ${theme.bgCard} shadow-2xl`}
      >
        {/* Top bar */}
        <div className={`p-3.5 px-4 border-b ${theme.border} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className={`text-xs font-semibold uppercase tracking-wider ${theme.textPrimary}`}>
              BROK AI Image Studio
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Image viewport */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-black/40">
          <img
            src={imageUrl}
            alt={prompt}
            className="max-h-[65vh] max-w-full rounded-xl object-contain shadow-lg"
          />
        </div>

        {/* Bottom bar with Prompt and Actions */}
        <div className={`p-4 border-t ${theme.border} flex flex-col sm:flex-row items-center justify-between gap-3`}>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-medium line-clamp-2 ${theme.textPrimary}`}>
              "{prompt}"
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyPrompt}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-black/10 dark:bg-white/10 text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Prompt'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Image</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
