import { ThemeMode } from '../types';

export interface ThemeColors {
  name: string;
  id: ThemeMode;
  bgMain: string;
  bgSidebar: string;
  bgCard: string;
  bgCardHover: string;
  bgInput: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentText: string;
  userBubble: string;
  assistantBubble: string;
  codeBg: string;
  badgeBg: string;
  glow: string;
}

export const THEMES: Record<ThemeMode, ThemeColors> = {
  dark: {
    name: 'Classic Dark',
    id: 'dark',
    bgMain: 'bg-[#121316]',
    bgSidebar: 'bg-[#18191e]',
    bgCard: 'bg-[#202228]',
    bgCardHover: 'hover:bg-[#282a32]',
    bgInput: 'bg-[#202228]',
    border: 'border-[#2e313b]',
    textPrimary: 'text-zinc-100',
    textSecondary: 'text-zinc-300',
    textMuted: 'text-zinc-400',
    accent: 'bg-amber-600',
    accentHover: 'hover:bg-amber-500',
    accentText: 'text-amber-400',
    userBubble: 'bg-[#2a2d37] text-zinc-100',
    assistantBubble: 'bg-transparent text-zinc-200',
    codeBg: 'bg-[#15161a]',
    badgeBg: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    glow: 'rgba(217, 119, 6, 0.25)',
  },
  light: {
    name: 'Clean Light',
    id: 'light',
    bgMain: 'bg-[#fbfbfb]',
    bgSidebar: 'bg-[#f4f4f5]',
    bgCard: 'bg-white',
    bgCardHover: 'hover:bg-zinc-50',
    bgInput: 'bg-white',
    border: 'border-zinc-200',
    textPrimary: 'text-zinc-900',
    textSecondary: 'text-zinc-700',
    textMuted: 'text-zinc-500',
    accent: 'bg-zinc-900',
    accentHover: 'hover:bg-zinc-800',
    accentText: 'text-zinc-900',
    userBubble: 'bg-zinc-100 text-zinc-900',
    assistantBubble: 'bg-transparent text-zinc-800',
    codeBg: 'bg-[#f1f3f5]',
    badgeBg: 'bg-zinc-100 text-zinc-800 border-zinc-200',
    glow: 'rgba(24, 24, 27, 0.15)',
  },
  blue: {
    name: 'Cosmic Blue',
    id: 'blue',
    bgMain: 'bg-[#090d16]',
    bgSidebar: 'bg-[#0e1422]',
    bgCard: 'bg-[#141d31]',
    bgCardHover: 'hover:bg-[#1a253d]',
    bgInput: 'bg-[#141d31]',
    border: 'border-[#1e2c4a]',
    textPrimary: 'text-slate-100',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    accent: 'bg-blue-600',
    accentHover: 'hover:bg-blue-500',
    accentText: 'text-blue-400',
    userBubble: 'bg-[#1d2945] text-slate-100',
    assistantBubble: 'bg-transparent text-slate-200',
    codeBg: 'bg-[#0a0f1b]',
    badgeBg: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
    glow: 'rgba(37, 99, 235, 0.3)',
  },
  green: {
    name: 'Emerald Forest',
    id: 'green',
    bgMain: 'bg-[#08120e]',
    bgSidebar: 'bg-[#0d1c16]',
    bgCard: 'bg-[#122820]',
    bgCardHover: 'hover:bg-[#18352b]',
    bgInput: 'bg-[#122820]',
    border: 'border-[#1b3e32]',
    textPrimary: 'text-emerald-50',
    textSecondary: 'text-emerald-200',
    textMuted: 'text-emerald-400/80',
    accent: 'bg-emerald-600',
    accentHover: 'hover:bg-emerald-500',
    accentText: 'text-emerald-400',
    userBubble: 'bg-[#1b3a2f] text-emerald-50',
    assistantBubble: 'bg-transparent text-emerald-100',
    codeBg: 'bg-[#091510]',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    glow: 'rgba(16, 185, 129, 0.3)',
  },
  purple: {
    name: 'Royal Amethyst',
    id: 'purple',
    bgMain: 'bg-[#0e0a19]',
    bgSidebar: 'bg-[#150f25]',
    bgCard: 'bg-[#1f1636]',
    bgCardHover: 'hover:bg-[#291e47]',
    bgInput: 'bg-[#1f1636]',
    border: 'border-[#302254]',
    textPrimary: 'text-purple-50',
    textSecondary: 'text-purple-200',
    textMuted: 'text-purple-300/80',
    accent: 'bg-purple-600',
    accentHover: 'hover:bg-purple-500',
    accentText: 'text-purple-400',
    userBubble: 'bg-[#2d1f4e] text-purple-50',
    assistantBubble: 'bg-transparent text-purple-100',
    codeBg: 'bg-[#110c1f]',
    badgeBg: 'bg-purple-500/15 text-purple-300 border-purple-500/25',
    glow: 'rgba(147, 51, 234, 0.3)',
  },
};
