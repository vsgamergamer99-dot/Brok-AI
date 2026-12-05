import React, { useState } from 'react';
import { X, Play, Code, Eye, RefreshCw } from 'lucide-react';
import { ThemeColors } from '../utils/theme';

interface CodePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: string;
  language: string;
  theme: ThemeColors;
}

export const CodePreviewModal: React.FC<CodePreviewModalProps> = ({
  isOpen,
  onClose,
  code,
  language,
  theme,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [iframeKey, setIframeKey] = useState(0);

  if (!isOpen) return null;

  // Construct iframe document
  const isHtml = ['html', 'htm'].includes(language.toLowerCase());
  const isJs = ['javascript', 'js'].includes(language.toLowerCase());
  const isSvg = language.toLowerCase() === 'svg';

  let previewContent = code;
  if (isJs) {
    previewContent = `
<!DOCTYPE html>
<html>
<head>
  <style>body { font-family: sans-serif; padding: 20px; color: #333; }</style>
</head>
<body>
  <div id="output"></div>
  <script>
    const logDiv = document.getElementById('output');
    console.log = function(...args) {
      const p = document.createElement('p');
      p.innerText = args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
      logDiv.appendChild(p);
    };
    try {
      ${code}
    } catch (err) {
      const p = document.createElement('p');
      p.style.color = 'red';
      p.innerText = 'Error: ' + err.message;
      logDiv.appendChild(p);
    }
  </script>
</body>
</html>
    `;
  } else if (isSvg && !code.includes('<!DOCTYPE html>')) {
    previewContent = `
<!DOCTYPE html>
<html>
<body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#18181b;">
  ${code}
</body>
</html>
    `;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={`w-full max-w-4xl h-[85vh] rounded-2xl border ${theme.border} ${theme.bgCard} shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className={`p-3.5 px-4 border-b ${theme.border} flex items-center justify-between`}>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold">
              {language}
            </span>
            <span className={`text-sm font-semibold ${theme.textPrimary}`}>
              Live Code Runner & Preview
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex bg-black/20 p-0.5 rounded-lg border border-inherit">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  activeTab === 'preview'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  activeTab === 'code'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Code</span>
              </button>
            </div>

            <button
              onClick={() => setIframeKey((k) => k + 1)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Refresh Preview"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden bg-white dark:bg-black/40">
          {activeTab === 'preview' ? (
            <iframe
              key={iframeKey}
              srcDoc={previewContent}
              title="Code Preview"
              sandbox="allow-scripts allow-modals"
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="w-full h-full p-4 overflow-auto font-mono text-xs sm:text-sm bg-[#121316] text-zinc-200">
              <pre>
                <code>{code}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
