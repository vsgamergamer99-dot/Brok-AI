import React, { useState } from 'react';
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  RotateCw,
  ExternalLink,
  Download,
  Sparkles,
  User,
  Play,
  Eye,
  Globe,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Message } from '../types';
import { ThemeColors } from '../utils/theme';
import { isSpeakingMessage, speakText, stopSpeaking } from '../utils/speech';

interface ChatMessageProps {
  message: Message;
  theme: ThemeColors;
  onRegenerate?: () => void;
  onPreviewCode?: (code: string, language: string) => void;
  onPreviewImage?: (imageUrl: string, prompt: string) => void;
  voiceName?: string;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  theme,
  onRegenerate,
  onPreviewCode,
  onPreviewImage,
  voiceName = 'Fenrir',
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isUser = message.role === 'user';

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      speakText(message.content, message.id, {
        voice: voiceName,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  };

  const handleDownloadImage = (url: string, prompt: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `brok-ai-${prompt.slice(0, 20).replace(/[^a-z0-9]/gi, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Render markdown with code blocks, tables, bold, italic, steps, and lists
  const renderFormattedContent = (content: string) => {
    if (!content) return null;

    // Split text by markdown code blocks (```lang ... ```)
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let codeIndex = 0;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      const textBefore = content.substring(lastIndex, match.index);
      if (textBefore) {
        parts.push(renderTextParagraphs(textBefore, `text-${lastIndex}`));
      }

      const lang = match[1] || 'code';
      const code = match[2];
      const currentIndex = codeIndex++;

      const isHtmlOrWeb = ['html', 'htm', 'svg', 'javascript', 'js'].includes(lang.toLowerCase());

      parts.push(
        <div
          key={`code-${currentIndex}`}
          className={`my-3.5 rounded-xl overflow-hidden border ${theme.border} ${theme.codeBg} shadow-xs`}
        >
          {/* Code block header */}
          <div className="flex items-center justify-between px-3.5 py-2 bg-black/20 text-xs border-b border-inherit select-none">
            <span className="font-mono text-xs uppercase tracking-wider text-amber-500 font-semibold">
              {lang}
            </span>
            <div className="flex items-center gap-1.5">
              {isHtmlOrWeb && onPreviewCode && (
                <button
                  onClick={() => onPreviewCode(code, lang)}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 font-medium text-[11px] transition-colors"
                  title="Run interactive preview"
                >
                  <Eye className="w-3 h-3" />
                  <span>Preview</span>
                </button>
              )}
              <button
                onClick={() => handleCopyCode(code, currentIndex)}
                className="flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10 text-zinc-300 font-medium text-[11px] transition-colors"
                title="Copy Code"
              >
                {copiedCodeIndex === currentIndex ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Code content */}
          <div className="p-3.5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-zinc-200">
            <pre>
              <code>{code}</code>
            </pre>
          </div>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    const textAfter = content.substring(lastIndex);
    if (textAfter) {
      parts.push(renderTextParagraphs(textAfter, `text-end`));
    }

    return parts;
  };

  // Helper to render text with bold, inline code, step-by-step reasoning, headers, lists
  const renderTextParagraphs = (text: string, keyPrefix: string) => {
    const lines = text.split('\n');
    const nodes: React.ReactNode[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith('### ')) {
        nodes.push(
          <h3 key={`${keyPrefix}-h3-${i}`} className={`text-base font-semibold mt-3 mb-1 ${theme.textPrimary}`}>
            {parseInline(line.substring(4))}
          </h3>
        );
      } else if (line.startsWith('## ')) {
        nodes.push(
          <h2 key={`${keyPrefix}-h2-${i}`} className={`text-lg font-bold mt-4 mb-2 ${theme.textPrimary}`}>
            {parseInline(line.substring(3))}
          </h2>
        );
      } else if (line.startsWith('# ')) {
        nodes.push(
          <h1 key={`${keyPrefix}-h1-${i}`} className={`text-xl font-extrabold mt-4 mb-2 ${theme.textPrimary}`}>
            {parseInline(line.substring(2))}
          </h1>
        );
      } else if (/^(\*|-)\s/.test(line)) {
        nodes.push(
          <li key={`${keyPrefix}-li-${i}`} className="ml-4 list-disc my-0.5 text-inherit">
            {parseInline(line.replace(/^(\*|-)\s/, ''))}
          </li>
        );
      } else if (/^\d+\.\s/.test(line)) {
        const num = line.match(/^(\d+)\.\s/)?.[1] || '1';
        nodes.push(
          <li key={`${keyPrefix}-oli-${i}`} className="ml-4 list-decimal my-0.5 text-inherit">
            {parseInline(line.replace(/^\d+\.\s/, ''))}
          </li>
        );
      } else if (line.startsWith('> ')) {
        nodes.push(
          <blockquote
            key={`${keyPrefix}-bq-${i}`}
            className="pl-3.5 my-2 border-l-2 border-amber-500/50 text-inherit/90 italic"
          >
            {parseInline(line.substring(2))}
          </blockquote>
        );
      } else if (/^Step\s+\d+[:.]/i.test(line)) {
        // Step-by-step reasoning highlight box
        nodes.push(
          <div
            key={`${keyPrefix}-step-${i}`}
            className="my-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-inherit flex items-start gap-2"
          >
            <span className="font-semibold text-amber-500 shrink-0 text-xs uppercase tracking-wide">
              {line.match(/^Step\s+\d+[:.]/i)?.[0]}
            </span>
            <div className="flex-1">
              {parseInline(line.replace(/^Step\s+\d+[:.]\s*/i, ''))}
            </div>
          </div>
        );
      } else if (line.trim() === '') {
        nodes.push(<div key={`${keyPrefix}-br-${i}`} className="h-2" />);
      } else {
        nodes.push(
          <p key={`${keyPrefix}-p-${i}`} className="my-1 text-inherit leading-relaxed">
            {parseInline(line)}
          </p>
        );
      }
    }

    return <div key={keyPrefix}>{nodes}</div>;
  };

  // Helper for inline markdown: bold (**), italic (*), inline code (`code`)
  const parseInline = (str: string): React.ReactNode => {
    const parts: (string | React.ReactNode)[] = [];
    const inlineRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g;
    let last = 0;
    let m: RegExpExecArray | null;

    while ((m = inlineRegex.exec(str)) !== null) {
      if (m.index > last) {
        parts.push(str.substring(last, m.index));
      }
      const matched = m[0];

      if (matched.startsWith('`')) {
        parts.push(
          <code
            key={m.index}
            className="px-1.5 py-0.5 rounded text-[12px] font-mono bg-black/10 dark:bg-white/10 text-amber-500 dark:text-amber-400 border border-amber-500/20"
          >
            {matched.slice(1, -1)}
          </code>
        );
      } else if (matched.startsWith('**')) {
        parts.push(
          <strong key={m.index} className="font-semibold text-inherit">
            {matched.slice(2, -2)}
          </strong>
        );
      } else if (matched.startsWith('*')) {
        parts.push(
          <em key={m.index} className="italic text-inherit">
            {matched.slice(1, -1)}
          </em>
        );
      } else if (matched.startsWith('[')) {
        const linkText = m[2];
        const linkUrl = m[3];
        parts.push(
          <a
            key={m.index}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-500 hover:underline inline-flex items-center gap-0.5"
          >
            {linkText}
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        );
      }
      last = m.index + matched.length;
    }

    if (last < str.length) {
      parts.push(str.substring(last));
    }

    return parts;
  };

  return (
    <div
      className={`py-3.5 px-3 sm:px-6 w-full flex justify-center transition-colors ${
        isUser ? 'bg-transparent' : 'bg-black/[0.02] dark:bg-white/[0.01]'
      }`}
    >
      <div className="max-w-3xl w-full flex gap-3.5 sm:gap-4 items-start">
        {/* Avatar */}
        <div className="shrink-0 mt-0.5 select-none">
          {isUser ? (
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-zinc-600/30 border border-zinc-500/30 flex items-center justify-center text-zinc-300">
              <User className="w-4 h-4" />
            </div>
          ) : (
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-400 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          )}
        </div>

        {/* Message Body */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-semibold ${theme.textPrimary}`}>
              {isUser ? 'You' : 'BROK AI'}
            </span>
            <span className={`text-[10px] ${theme.textMuted}`}>
              {new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          {/* User Attached Image (if present) */}
          {message.imageAttachment && (
            <div className="mb-2.5">
              <img
                src={message.imageAttachment.data}
                alt="Uploaded attachment"
                className="max-h-60 rounded-xl border border-inherit object-contain bg-black/10 cursor-pointer hover:opacity-95 transition-opacity"
                onClick={() =>
                  onPreviewImage?.(
                    message.imageAttachment!.data,
                    message.imageAttachment!.name || 'Uploaded image'
                  )
                }
              />
            </div>
          )}

          {/* Message Text Content */}
          <div
            className={`text-sm sm:text-[15px] leading-relaxed break-words ${
              isUser
                ? `inline-block px-4 py-2.5 rounded-2xl ${theme.userBubble}`
                : `${theme.assistantBubble}`
            }`}
          >
            {renderFormattedContent(message.content)}

            {/* Streaming Cursor */}
            {message.isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-amber-500 animate-pulse align-middle" />
            )}
          </div>

          {/* Generated Image Result (if generated by Brok AI) */}
          {message.generatedImage && (
            <div
              className={`mt-3.5 p-3 rounded-2xl border ${theme.border} ${theme.bgCard} shadow-xs space-y-2.5 max-w-lg`}
            >
              <div className="relative group rounded-xl overflow-hidden bg-black/20">
                <img
                  src={message.generatedImage.imageUrl}
                  alt={message.generatedImage.prompt}
                  className="w-full h-auto object-cover rounded-xl cursor-pointer transition-transform duration-200 group-hover:scale-[1.01]"
                  onClick={() =>
                    onPreviewImage?.(
                      message.generatedImage!.imageUrl,
                      message.generatedImage!.prompt
                    )
                  }
                />
                <button
                  onClick={() =>
                    onPreviewImage?.(
                      message.generatedImage!.imageUrl,
                      message.generatedImage!.prompt
                    )
                  }
                  className="absolute bottom-2 right-2 p-2 rounded-lg bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  title="View full screen"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="min-w-0">
                  <p className={`text-xs font-medium truncate ${theme.textPrimary}`}>
                    "{message.generatedImage.prompt}"
                  </p>
                  {message.generatedImage.style && (
                    <span className="inline-block text-[10px] text-amber-500 uppercase font-semibold">
                      Style: {message.generatedImage.style}
                    </span>
                  )}
                </div>

                <button
                  onClick={() =>
                    handleDownloadImage(
                      message.generatedImage!.imageUrl,
                      message.generatedImage!.prompt
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 flex items-center gap-1.5 shrink-0 transition-colors"
                  title="Download Image"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          )}

          {/* Image Generating In Progress Indicator */}
          {message.isGeneratingImage && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-400 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating high-fidelity image with Gemini...</span>
            </div>
          )}

          {/* Grounding Sources (Google Search Grounding) */}
          {message.groundingSources && message.groundingSources.length > 0 && (
            <div className={`mt-3 pt-2.5 border-t ${theme.border} text-xs space-y-1.5`}>
              <div className="flex items-center gap-1.5 font-semibold text-zinc-400">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                <span>Sources from Google Search</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {message.groundingSources.map((source, sIdx) => (
                  <a
                    key={sIdx}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] bg-black/5 dark:bg-white/5 hover:bg-amber-500/15 text-zinc-300 hover:text-amber-400 border border-inherit transition-colors"
                  >
                    <span className="truncate max-w-[180px]">{source.title}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Error Notice */}
          {message.error && (
            <div className="mt-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{message.error}</span>
            </div>
          )}

          {/* Assistant Action Bar (Copy, Speak Voice, Regenerate) */}
          {!isUser && !message.isStreaming && message.content && (
            <div className="flex items-center gap-1 mt-2.5 select-none">
              {/* Voice Speak Button */}
              <button
                onClick={handleToggleSpeech}
                className={`p-1.5 rounded-md text-xs transition-colors flex items-center gap-1 ${
                  isSpeaking
                    ? 'text-amber-400 bg-amber-500/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                title={isSpeaking ? 'Stop speaking' : 'Listen with natural male voice'}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    <span className="text-[11px] text-amber-400">Playing</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Speak</span>
                  </>
                )}
              </button>

              {/* Copy Message Button */}
              <button
                onClick={handleCopyMessage}
                className="p-1.5 rounded-md text-xs text-zinc-400 hover:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center gap-1"
                title="Copy full response"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Copy</span>
                  </>
                )}
              </button>

              {/* Regenerate Button */}
              {onRegenerate && (
                <button
                  onClick={onRegenerate}
                  className="p-1.5 rounded-md text-xs text-zinc-400 hover:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center gap-1"
                  title="Regenerate response"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Retry</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
