import React from 'react';
import {
  Sparkles,
  Code2,
  Calculator,
  Image as ImageIcon,
  Languages,
  Compass,
  Lightbulb,
} from 'lucide-react';
import { AppView } from '../types';
import { ThemeColors } from '../utils/theme';
import { FeatureCards } from './FeatureCards';

interface EmptyStateProps {
  theme: ThemeColors;
  onSelectPrompt: (prompt: string) => void;
  onSelectFeature?: (view: AppView) => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  theme,
  onSelectPrompt,
  onSelectFeature,
}) => {
  const suggestions = [
    {
      category: 'Science & Logic',
      icon: <Calculator className="w-4 h-4 text-emerald-400" />,
      title: 'Step-by-step Math & Physics',
      prompt: 'Explain the Schrödinger equation and solve a 1D quantum particle in a box step by step.',
    },
    {
      category: 'Coding Intelligence',
      icon: <Code2 className="w-4 h-4 text-blue-400" />,
      title: 'Full-stack & Algorithms',
      prompt: 'Write a complete, responsive interactive stopwatch component in React with start, pause, lap, and reset features.',
    },
    {
      category: 'Image Generation',
      icon: <ImageIcon className="w-4 h-4 text-purple-400" />,
      title: 'Creative Art & Visuals',
      prompt: 'Generate an image of a majestic cybernetic snow leopard perched on a neon-lit futuristic Himalayan cliff, 8k cinematic lighting.',
    },
    {
      category: 'Friendly Chat',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      title: 'Say Hello & Chat',
      prompt: 'Hey Brok! How are you doing today?',
    },
    {
      category: 'General Knowledge & Web',
      icon: <Compass className="w-4 h-4 text-cyan-400" />,
      title: 'Live Research & GK',
      prompt: 'What are the most recent space missions launched in 2025 and 2026? Give a structured timeline.',
    },
    {
      category: 'Ideas & Writing',
      icon: <Lightbulb className="w-4 h-4 text-rose-400" />,
      title: 'Creative Problem Solving',
      prompt: 'Give me 3 innovative tech startup ideas for renewable energy storage, evaluating feasibility and market impact.',
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 max-w-3xl mx-auto w-full select-none">
      {/* Centered Claude-style Greeting */}
      <div className="text-center space-y-3 mb-8 sm:mb-10">
        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-amber-400/20 border border-amber-500/30 mb-2 shadow-inner">
          <Sparkles className="w-8 h-8 text-amber-500 dark:text-amber-400" />
        </div>
        <h1 className={`text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight ${theme.textPrimary}`}>
          What's coming?
        </h1>
        <p className={`text-sm sm:text-base max-w-lg mx-auto ${theme.textSecondary}`}>
          I'm Brok, your friendly assistant. Talk to me like a friend—simple, natural, and always ready to help!
        </p>
      </div>

      {/* Four Attractive Feature Cards */}
      {onSelectFeature && (
        <FeatureCards theme={theme} onSelectFeature={onSelectFeature} />
      )}

      {/* Suggested Prompt Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full">
        {suggestions.map((item, index) => (
          <button
            key={index}
            onClick={() => onSelectPrompt(item.prompt)}
            className={`p-3.5 rounded-2xl border text-left transition-all duration-150 flex flex-col justify-between gap-2 ${theme.bgCard} ${theme.border} ${theme.bgCardHover} hover:border-amber-500/40 hover:scale-[1.01] shadow-2xs group`}
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 group-hover:scale-110 transition-transform">
                {item.icon}
              </div>
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${theme.textMuted}`}>
                {item.category}
              </span>
            </div>
            <div>
              <p className={`text-xs sm:text-sm font-medium ${theme.textPrimary} group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors`}>
                {item.title}
              </p>
              <p className={`text-xs mt-0.5 line-clamp-2 ${theme.textMuted}`}>
                "{item.prompt}"
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
