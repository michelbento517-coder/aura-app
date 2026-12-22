import React from 'react';
import {
  ChevronDown,
  Disc3,
  Heart,
  ListMusic,
  Moon,
  Music4,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Waves,
} from 'lucide-react';
import {formatDuration} from '../../lib/formatters';
import {t} from '../../lib/i18n';
import type {AuraSettings, AuraThemePalette, AuraTrack, LangCode} from '../../types/aura';
import {AudioVisualizer} from '../AudioVisualizer';

interface AuraNowPlayingProps {
  isOpen: boolean;
  track: AuraTrack | null;
  isFavorite: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  settings: AuraSettings;
  lang: LangCode;
  coverTheme: AuraThemePalette;
  sleepTimerSeconds: number | null;
  analyser: AnalyserNode | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onAddToPlaylist: () => void;
  onOpenQueue: () => void;
  onOpenLyrics: () => void;
  onOpenInfo: () => void;
  onCycleSpeed: () => void;
  onOpenSleep: () => void;
  onOpenEq: () => void;
  onToggleVisualMode: () => void;
}

export const AuraNowPlaying: React.FC<AuraNowPlayingProps> = ({
  isOpen,
  track,
  isFavorite,
  isPlaying,
  currentTime,
  duration,
  settings,
  lang,
  coverTheme,
  sleepTimerSeconds,
  analyser,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onAddToPlaylist,
  onOpenQueue,
  onOpenLyrics,
  onOpenInfo,
  onCycleSpeed,
  onOpenSleep,
  onOpenEq,
  onToggleVisualMode,
}) => {
  if (!isOpen || !track) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      style={{
        backgroundColor: 'var(--aura-bg)',
        backgroundImage: `radial-gradient(circle at 50% 18%, var(--aura-tint) 0%, transparent 72%)`,
        color: 'var(--aura-text)',
      }}
      className="aura-theme-transition fixed inset-0 z-40 flex flex-col overflow-y-auto pt-safe pb-safe"
    >
      <div className="w-full max-w-xl mx-auto flex-1 flex flex-col justify-between px-6 py-5 gap-5">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'cancel')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)] hover:text-[var(--aura-text)] transition"
          >
            <ChevronDown className="w-6 h-6" />
          </button>

          <span className="text-xs font-semibold tracking-widest text-[var(--aura-text-muted)]">
            {t(lang, 'nowPlayingUpper')}
          </span>

          <button
            type="button"
            onClick={onToggleVisualMode}
            aria-label={
              settings.npVisualMode === 'vinyl' ? t(lang, 'spectrumMode') : t(lang, 'vinylMode')
            }
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)] hover:text-[var(--aura-text)] transition"
          >
            {settings.npVisualMode === 'vinyl' ? (
              <Waves className="w-5 h-5" />
            ) : (
              <Disc3 className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Center Showcase: Full-bleed Circular Spinning Cover OR Real-time Spectrum Visualizer */}
        <div className="flex flex-col items-center justify-center min-h-[260px] sm:min-h-[320px]">
          {settings.npVisualMode === 'vinyl' ? (
            <div className="relative mx-auto flex items-center justify-center">
              <div
                className={`aura-vinyl ${isPlaying ? 'playing' : ''}`}
                style={{
                  animationName: 'aura-spin',
                  animationDuration: '14s',
                  animationTimingFunction: 'linear',
                  animationIterationCount: 'infinite',
                  animationPlayState: isPlaying ? 'running' : 'paused',
                }}
                role="img"
                aria-label={track.name}
              >
                {track.cover ? (
                  <img
                    src={track.cover}
                    alt={track.name}
                    className="w-full h-full object-cover object-center scale-[1.05] block rounded-full select-none pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center bg-[var(--aura-surface)] text-[var(--aura-text-muted)]">
                    <Music4 className="w-16 h-16 opacity-60" />
                  </div>
                )}
                {/* Subtle rotating vinyl grooves so spin is visibly clear */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full opacity-30"
                  style={{
                    background:
                      'repeating-radial-gradient(circle at center, transparent 0, transparent 7px, rgba(0,0,0,0.28) 8px, transparent 9px)',
                  }}
                />
                {/* Center vinyl spindle dot */}
                <div
                  aria-hidden="true"
                  style={{
                    backgroundColor: 'var(--aura-bg)',
                    borderColor: 'var(--aura-border)',
                  }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 shadow-inner"
                />
              </div>

              {/* Stationary light-reflection sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/20"
                style={{
                  background:
                    'conic-gradient(from 40deg, rgba(255,255,255,0.14) 0deg, transparent 55deg, transparent 180deg, rgba(255,255,255,0.1) 220deg, transparent 275deg)',
                }}
              />
            </div>
          ) : (
            <div className="w-full flex flex-col items-center gap-6">
              {track.cover && (
                <img
                  src={track.cover}
                  alt={track.name}
                  className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl object-cover shadow-2xl border border-[var(--aura-border)]"
                />
              )}
              <div className="w-full px-2">
                <AudioVisualizer
                  analyser={analyser}
                  isPlaying={isPlaying}
                  mode="bars"
                  accentColor={coverTheme.accent}
                  accentSoft={coverTheme.accentSoft}
                />
              </div>
            </div>
          )}
        </div>

        {/* Track Title & Favorite */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onOpenInfo}
              className="min-w-0 flex-1 text-left group"
            >
              <h2 className="font-display text-xl sm:text-2xl font-bold truncate group-hover:underline">
                {track.name}
              </h2>
              <p className="text-sm text-[var(--aura-text-muted)] truncate mt-0.5">
                {track.artist}
                {track.album ? ` · ${track.album}` : ''}
              </p>
            </button>

            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={t(lang, 'favorites')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition ${
                isFavorite
                  ? 'text-red-500'
                  : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
              }`}
            >
              <Heart className={`w-6 h-6 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Seek Bar */}
          <div>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              aria-label={t(lang, 'progress')}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              style={{
                background: `linear-gradient(to right, ${coverTheme.text} ${progressPct}%, ${coverTheme.rangeTrack} ${progressPct}%)`,
              }}
              className="aura-range w-full h-1.5 rounded-full"
            />
            <div className="flex justify-between text-[11px] font-mono-tabular text-[var(--aura-text-muted)] mt-1.5">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Main Transport Controls */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={t(lang, 'shuffle')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition ${
                settings.shuffle
                  ? 'text-[var(--aura-text)] bg-[var(--aura-surface-hover)]'
                  : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label={t(lang, 'prevTrack')}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full hover:bg-[var(--aura-surface)] transition"
            >
              <SkipBack className="w-7 h-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? t(lang, 'pause') : t(lang, 'play')}
              style={{
                backgroundColor: 'var(--aura-accent)',
                color: 'var(--aura-accent-fg)',
              }}
              className="w-[72px] h-[72px] rounded-full flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-current" />
              ) : (
                <Play className="w-7 h-7 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label={t(lang, 'nextTrack')}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full hover:bg-[var(--aura-surface)] transition"
            >
              <SkipForward className="w-7 h-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={t(lang, 'repeat')}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition ${
                settings.repeatMode > 0
                  ? 'text-[var(--aura-text)] bg-[var(--aura-surface-hover)]'
                  : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
              }`}
            >
              {settings.repeatMode === 2 ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Aura Action Chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onAddToPlaylist}
              aria-label={t(lang, 'addToPlaylist')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full bg-[var(--aura-surface)] border border-[var(--aura-border)] text-[var(--aura-text)] text-xs font-semibold hover:bg-[var(--aura-surface-hover)] transition"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenQueue}
              aria-label={t(lang, 'upNext')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full bg-[var(--aura-surface)] border border-[var(--aura-border)] text-[var(--aura-text)] text-xs font-semibold hover:bg-[var(--aura-surface-hover)] transition"
            >
              <ListMusic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenLyrics}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full bg-[var(--aura-surface)] border border-[var(--aura-border)] text-[var(--aura-text)] text-xs font-semibold hover:bg-[var(--aura-surface-hover)] transition"
            >
              {t(lang, 'lyrics')}
            </button>

            <button
              type="button"
              onClick={onOpenEq}
              aria-label={t(lang, 'equalizer')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full bg-[var(--aura-surface)] border border-[var(--aura-border)] text-[var(--aura-text)] text-xs font-semibold hover:bg-[var(--aura-surface-hover)] transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>EQ</span>
            </button>

            <button
              type="button"
              onClick={onCycleSpeed}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full bg-[var(--aura-surface)] border border-[var(--aura-border)] text-[var(--aura-text)] text-xs font-mono-tabular font-semibold hover:bg-[var(--aura-surface-hover)] transition"
            >
              {settings.playbackRate}x
            </button>

            <button
              type="button"
              onClick={onOpenSleep}
              style={
                sleepTimerSeconds !== null
                  ? {backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}
                  : undefined
              }
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold border border-[var(--aura-border)] transition ${
                sleepTimerSeconds !== null
                  ? ''
                  : 'bg-[var(--aura-surface)] text-[var(--aura-text)] hover:bg-[var(--aura-surface-hover)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">
                {sleepTimerSeconds !== null ? formatDuration(sleepTimerSeconds) : t(lang, 'sleep')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
