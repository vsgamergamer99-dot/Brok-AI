import React from 'react';
import {
  MapPin,
  Camera,
  Mic,
  Languages,
  ArrowUpRight,
  Compass,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { AppView } from '../types';

interface FeatureCardsProps {
  theme: ThemeColors;
  onSelectFeature: (view: AppView) => void;
}

export const FeatureCards: React.FC<FeatureCardsProps> = ({ theme, onSelectFeature }) => {
  const features = [
    {
      id: 'maps' as AppView,
      title: 'Google Maps',
      subtitle: 'Official Google Maps Platform',
      description: 'Search places, discover nearby restaurants, hospitals & schools, plan driving, walking or cycling routes.',
      badge: 'Interactive GPS',
      icon: <Compass className="w-5 h-5 text-blue-400" />,
      gradient: 'from-blue-600/20 via-cyan-500/10 to-transparent',
      borderColor: 'border-blue-500/30 hover:border-blue-400',
      badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
      textColor: 'group-hover:text-blue-400',
    },
    {
      id: 'lens' as AppView,
      title: 'Google Lens AI',
      subtitle: 'Gemini Visual Intelligence',
      description: 'Capture or upload photos to identify objects, read text (OCR), solve complex math problems, and scan docs.',
      badge: 'Camera & Vision',
      icon: <Camera className="w-5 h-5 text-rose-400" />,
      gradient: 'from-rose-600/20 via-amber-500/10 to-transparent',
      borderColor: 'border-rose-500/30 hover:border-rose-400',
      badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      textColor: 'group-hover:text-rose-400',
    },
    {
      id: 'voice' as AppView,
      title: 'Voice Assistant',
      subtitle: 'Real-Time Conversational AI',
      description: 'Talk hands-free in Hindi, English, or Hinglish with a natural male voice, voice interruption, and auto-playback.',
      badge: 'Natural Male Voice',
      icon: <Mic className="w-5 h-5 text-amber-400" />,
      gradient: 'from-amber-600/20 via-orange-500/10 to-transparent',
      borderColor: 'border-amber-500/30 hover:border-amber-400',
      badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      textColor: 'group-hover:text-amber-400',
    },
    {
      id: 'translator' as AppView,
      title: 'Advanced Translator',
      subtitle: '100+ Languages Engine',
      description: 'Instant bilingual & multilingual translation between Hindi, English, and 100+ languages with speech & OCR.',
      badge: '100+ Languages',
      icon: <Languages className="w-5 h-5 text-emerald-400" />,
      gradient: 'from-emerald-600/20 via-teal-500/10 to-transparent',
      borderColor: 'border-emerald-500/30 hover:border-emerald-400',
      badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      textColor: 'group-hover:text-emerald-400',
    },
  ];

  return (
    <div className="w-full my-6 select-none">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span className={`text-xs font-bold uppercase tracking-wider ${theme.textPrimary}`}>
            Integrated Google Services & Tools
          </span>
        </div>
        <span className={`text-[11px] ${theme.textMuted}`}>Click to open application</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {features.map((f) => (
          <button
            key={f.id}
            onClick={() => onSelectFeature(f.id)}
            className={`group relative p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between overflow-hidden ${theme.bgCard} ${f.borderColor} hover:scale-[1.02] shadow-sm hover:shadow-lg`}
          >
            {/* Subtle Gradient Backdrop */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${f.gradient} opacity-40 group-hover:opacity-80 transition-opacity pointer-events-none`}
            />

            <div className="relative z-10 flex items-start justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-black/10 dark:bg-white/10 backdrop-blur-xs group-hover:scale-110 transition-transform">
                {f.icon}
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${f.badgeColor}`}>
                {f.badge}
              </span>
            </div>

            <div className="relative z-10 space-y-1">
              <div className="flex items-center justify-between">
                <h3 className={`text-sm sm:text-base font-bold tracking-tight ${theme.textPrimary} ${f.textColor} transition-colors flex items-center gap-1`}>
                  <span>{f.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </h3>
              </div>
              <p className={`text-[11px] font-semibold ${theme.textMuted}`}>
                {f.subtitle}
              </p>
              <p className={`text-xs line-clamp-2 mt-1 leading-relaxed ${theme.textSecondary}`}>
                {f.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
