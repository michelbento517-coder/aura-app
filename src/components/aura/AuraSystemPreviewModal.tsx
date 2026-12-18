import React, {useEffect, useState} from 'react';
import {
  BatteryCharging,
  Bluetooth,
  Disc3,
  Heart,
  Lock,
  Music4,
  Pause,
  Play,
  Signal,
  SkipBack,
  SkipForward,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import {formatDuration} from '../../lib/formatters';
import {t} from '../../lib/i18n';
import type {AuraThemePalette, AuraTrack, LangCode} from '../../types/aura';

interface AuraSystemPreviewModalProps {
  isOpen: boolean;
  track: AuraTrack | null;
  isPlaying: boolean;
  isFavorite: boolean;
  currentTime: number;
  duration: number;
  coverTheme: AuraThemePalette;
  lang: LangCode;
  rtl?: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleFavorite: () => void;
  onLoadDemo: () => void;
}

type PreviewTab = 'lock' | 'notification' | 'widgets';
type OsPlatform = 'ios' | 'android';

export const AuraSystemPreviewModal: React.FC<AuraSystemPreviewModalProps> = ({
  isOpen,
  track,
  isPlaying,
  isFavorite,
  currentTime,
  duration,
  coverTheme,
  lang,
  rtl = false,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onLoadDemo,
}) => {
  const [tab, setTab] = useState<PreviewTab>('lock');
  const [os, setOs] = useState<OsPlatform>(() =>
    typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)
      ? 'ios'
      : 'android'
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!isOpen) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const hhmm = now.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', hour12: false});
  const dateLabel = now.toLocaleDateString(lang === 'pt' ? 'pt-PT' : undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 34;
  const title = track?.name || 'Horizonte Noturno';
  const artist = track?.artist || 'Estúdio Aura';
  const album = track?.album || 'Atmosferas Offline';
  const cover = track?.cover || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--aura-bg-elevated)',
          color: 'var(--aura-text)',
          borderColor: 'var(--aura-border)',
        }}
        className="aura-theme-transition w-full max-w-2xl rounded-t-[28px] sm:rounded-3xl border-t sm:border p-4 sm:p-6 pb-safe shadow-2xl max-h-[92vh] overflow-y-auto no-scrollbar"
      >
        <div
          style={{backgroundColor: 'var(--aura-border)'}}
          className="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold truncate">
              {t(lang, 'systemPreview')}
            </h3>
            <p className="text-xs text-[var(--aura-text-muted)] truncate">
              {title} · {artist}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'cancel')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--aura-text-muted)] hover:bg-[var(--aura-surface)] hover:text-[var(--aura-text)] transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs + OS Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div
            style={{backgroundColor: 'var(--aura-surface)', borderColor: 'var(--aura-border)'}}
            className="inline-flex p-1 rounded-full border gap-1"
          >
            {(
              [
                ['lock', t(lang, 'lockScreen')],
                ['notification', t(lang, 'notificationBar')],
                ['widgets', t(lang, 'widgetsLabel')],
              ] as Array<[PreviewTab, string]>
            ).map(([id, label]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  style={
                    active
                      ? {backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}
                      : undefined
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                    active ? '' : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {tab !== 'widgets' && (
            <div
              style={{backgroundColor: 'var(--aura-surface)', borderColor: 'var(--aura-border)'}}
              className="inline-flex p-1 rounded-full border gap-1"
            >
              {(['ios', 'android'] as OsPlatform[]).map((p) => {
                const active = os === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setOs(p)}
                    style={
                      active
                        ? {backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}
                        : undefined
                    }
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase transition ${
                      active ? '' : 'text-[var(--aura-text-muted)] hover:text-[var(--aura-text)]'
                    }`}
                  >
                    {p === 'ios' ? 'iOS' : 'Android'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!track && (
          <div
            style={{backgroundColor: 'var(--aura-surface)', borderColor: 'var(--aura-border)'}}
            className="mb-4 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border"
          >
            <span className="text-xs text-[var(--aura-text-muted)]">
              Carregue uma música para testar ao vivo nos controles abaixo.
            </span>
            <button
              type="button"
              onClick={onLoadDemo}
              style={{backgroundColor: 'var(--aura-accent)', color: 'var(--aura-accent-fg)'}}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Demo</span>
            </button>
          </div>
        )}

        {/* TAB 1: LOCK SCREEN */}
        {tab === 'lock' && (
          <div className="flex justify-center">
            <div
              style={{
                backgroundColor: coverTheme.bg,
                backgroundImage: `radial-gradient(circle at 50% 28%, ${coverTheme.tint} 0%, ${coverTheme.bg} 78%)`,
                color: coverTheme.text,
                borderColor: 'rgba(255,255,255,0.18)',
              }}
              className="relative w-full max-w-[330px] rounded-[42px] border-[6px] shadow-2xl overflow-hidden px-5 pt-3 pb-5 flex flex-col justify-between min-h-[540px]"
            >
              {/* Status bar / Dynamic Island or Punch-hole */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold opacity-85 mb-4">
                  <span>{os === 'ios' ? '5G' : hhmm}</span>
                  {os === 'ios' ? (
                    <div className="h-6 px-3 rounded-full bg-black text-white flex items-center gap-2 shadow">
                      {cover ? (
                        <img
                          src={cover}
                          alt=""
                          className={`w-3.5 h-3.5 rounded-full object-cover ${
                            isPlaying ? 'aura-vinyl playing' : ''
                          }`}
                          style={{
                            width: 14,
                            height: 14,
                            border: 'none',
                            boxShadow: 'none',
                            animation: 'aura-spin 8s linear infinite',
                            animationPlayState: isPlaying ? 'running' : 'paused',
                          }}
                        />
                      ) : (
                        <Music4 className="w-3 h-3" />
                      )}
                      <div className="flex items-end gap-[2px] h-2.5">
                        <span className={`w-[2px] bg-white rounded-full ${isPlaying ? 'aura-eq-bar' : 'h-1'}`} />
                        <span className={`w-[2px] bg-white rounded-full ${isPlaying ? 'aura-eq-bar' : 'h-1.5'}`} />
                        <span className={`w-[2px] bg-white rounded-full ${isPlaying ? 'aura-eq-bar' : 'h-1'}`} />
                      </div>
                    </div>
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full bg-black" />
                  )}
                  <div className="flex items-center gap-1.5">
                    <Signal className="w-3 h-3" />
                    <Wifi className="w-3 h-3" />
                    <BatteryCharging className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Lock Icon + Clock */}
                <div className="text-center mt-1">
                  <Lock className="w-4 h-4 mx-auto opacity-75 mb-1" />
                  <p className="text-xs font-medium capitalize opacity-80">{dateLabel}</p>
                  <p className="font-display text-6xl font-bold tracking-tight leading-none mt-1">
                    {hhmm}
                  </p>
                </div>
              </div>

              {/* Center Spinning Disc Artwork on Lock Screen */}
              <div className="my-4 flex justify-center">
                <div
                  className="relative w-40 h-40 rounded-full overflow-hidden shadow-2xl border"
                  style={{
                    borderColor: coverTheme.border,
                    animation: 'aura-spin 14s linear infinite',
                    animationPlayState: isPlaying ? 'running' : 'paused',
                  }}
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={title}
                      className="w-full h-full object-cover scale-[1.05] block rounded-full"
                    />
                  ) : (
                    <div
                      style={{backgroundColor: coverTheme.surface}}
                      className="w-full h-full grid place-items-center"
                    >
                      <Music4 className="w-12 h-12 opacity-60" />
                    </div>
                  )}
                  <div
                    style={{backgroundColor: coverTheme.bg, borderColor: coverTheme.border}}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border"
                  />
                </div>
              </div>

              {/* Lock Screen Media Card */}
              <div
                style={{
                  backgroundColor: coverTheme.surface,
                  borderColor: coverTheme.border,
                }}
                className={`backdrop-blur-xl border p-4 space-y-3 ${
                  os === 'ios' ? 'rounded-[26px]' : 'rounded-[22px]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{title}</p>
                    <p className="text-xs opacity-75 truncate">
                      {artist} · {album}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={t(lang, 'favorites')}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                      isFavorite ? 'text-red-500' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {/* Scrubber */}
                <div>
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={track ? Math.min(currentTime, duration || 1) : 34}
                    onChange={(e) => track && onSeek(parseFloat(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, ${coverTheme.text} ${progressPct}%, ${coverTheme.rangeTrack} ${progressPct}%)`,
                    }}
                    className="aura-range w-full h-1 rounded-full"
                  />
                  <div className="flex justify-between text-[10px] font-mono-tabular opacity-70 mt-1">
                    <span>{formatDuration(track ? currentTime : 9)}</span>
                    <span>{formatDuration(track ? duration : 28)}</span>
                  </div>
                </div>

                {/* Transport */}
                <div className="flex items-center justify-around pt-0.5">
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Anterior"
                    className="p-2 rounded-full hover:bg-white/10 transition"
                  >
                    <SkipBack className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                    style={{backgroundColor: coverTheme.accent, color: coverTheme.accentFg}}
                    className="w-11 h-11 rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Seguinte"
                    className="p-2 rounded-full hover:bg-white/10 transition"
                  >
                    <SkipForward className="w-5 h-5 fill-current" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NOTIFICATION BAR */}
        {tab === 'notification' && (
          <div className="space-y-4">
            <div
              style={{
                backgroundColor: coverTheme.bg,
                borderColor: coverTheme.border,
                color: coverTheme.text,
              }}
              className="w-full max-w-md mx-auto rounded-[32px] border p-4 shadow-2xl space-y-3"
            >
              {/* Simulated Top Status Shade */}
              <div className="flex items-center justify-between text-[11px] font-semibold opacity-75 px-1">
                <span>{hhmm} · Aura</span>
                <div className="flex items-center gap-2">
                  <Bluetooth className="w-3.5 h-3.5" />
                  <Wifi className="w-3.5 h-3.5" />
                  <BatteryCharging className="w-4 h-4" />
                </div>
              </div>

              {/* Expanded Media Notification Card */}
              <div
                style={{
                  backgroundColor: coverTheme.bgElevated,
                  borderColor: coverTheme.border,
                }}
                className={`border p-4 shadow-xl space-y-3 ${
                  os === 'ios' ? 'rounded-[24px]' : 'rounded-[22px]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold opacity-80">
                    <Disc3
                      className="w-3.5 h-3.5"
                      style={{
                        animation: 'aura-spin 6s linear infinite',
                        animationPlayState: isPlaying ? 'running' : 'paused',
                      }}
                    />
                    <span>Aura · Offline</span>
                  </span>
                  <span
                    style={{backgroundColor: coverTheme.surface, color: coverTheme.text}}
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  >
                    {os === 'ios' ? 'iPhone' : 'Alto-falante'}
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <div
                    className="w-14 h-14 rounded-full overflow-hidden shrink-0 border shadow-md"
                    style={{
                      borderColor: coverTheme.border,
                      animation: 'aura-spin 12s linear infinite',
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={title}
                        className="w-full h-full object-cover scale-[1.05] block rounded-full"
                      />
                    ) : (
                      <div
                        style={{backgroundColor: coverTheme.surface}}
                        className="w-full h-full grid place-items-center"
                      >
                        <Music4 className="w-6 h-6 opacity-60" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{title}</p>
                    <p className="text-xs opacity-75 truncate">{artist}</p>
                  </div>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                    style={{backgroundColor: coverTheme.accent, color: coverTheme.accentFg}}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow hover:scale-105 active:scale-95 transition"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>

                {/* Progress + Actions */}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Anterior"
                    className="p-1.5 rounded-full hover:bg-white/10 transition shrink-0"
                  >
                    <SkipBack className="w-4 h-4 fill-current" />
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={track ? Math.min(currentTime, duration || 1) : 34}
                    onChange={(e) => track && onSeek(parseFloat(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, ${coverTheme.accent} ${progressPct}%, ${coverTheme.rangeTrack} ${progressPct}%)`,
                    }}
                    className="aura-range flex-1 h-1 rounded-full"
                  />

                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Seguinte"
                    className="p-1.5 rounded-full hover:bg-white/10 transition shrink-0"
                  >
                    <SkipForward className="w-4 h-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={t(lang, 'favorites')}
                    className={`p-1.5 rounded-full transition shrink-0 ${
                      isFavorite ? 'text-red-500' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HOME SCREEN WIDGETS (iOS & ANDROID) */}
        {tab === 'widgets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* iOS WidgetKit */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--aura-text-muted)]">
                  Widget iOS (4×2)
                </span>
                <span className="text-[11px] text-[var(--aura-text-muted)]">WidgetKit</span>
              </div>

              <div
                style={{
                  backgroundColor: coverTheme.bg,
                  backgroundImage: `linear-gradient(135deg, ${coverTheme.tint} 0%, ${coverTheme.bgElevated} 100%)`,
                  color: coverTheme.text,
                  borderColor: coverTheme.border,
                }}
                className="rounded-[28px] border p-4 shadow-xl space-y-3"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className="relative w-16 h-16 rounded-full overflow-hidden shrink-0 border shadow-lg"
                    style={{
                      borderColor: coverTheme.border,
                      animation: 'aura-spin 12s linear infinite',
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={title}
                        className="w-full h-full object-cover scale-[1.05] block rounded-full"
                      />
                    ) : (
                      <div
                        style={{backgroundColor: coverTheme.surface}}
                        className="w-full h-full grid place-items-center"
                      >
                        <Music4 className="w-6 h-6 opacity-70" />
                      </div>
                    )}
                    <div
                      style={{backgroundColor: coverTheme.bg}}
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-65">
                      Aura
                    </span>
                    <p className="text-sm font-bold truncate leading-tight mt-0.5">{title}</p>
                    <p className="text-xs opacity-75 truncate">{artist}</p>
                  </div>

                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={t(lang, 'favorites')}
                    className={`p-2 rounded-full transition ${
                      isFavorite ? 'text-red-500' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="h-1 rounded-full overflow-hidden" style={{backgroundColor: coverTheme.rangeTrack}}>
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{width: `${progressPct}%`, backgroundColor: coverTheme.accent}}
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[10px] font-mono-tabular opacity-70">
                    {formatDuration(track ? currentTime : 9)}
                  </span>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={onPrev} aria-label="Anterior" className="p-1.5">
                      <SkipBack className="w-4 h-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                      style={{backgroundColor: coverTheme.accent, color: coverTheme.accentFg}}
                      className="w-9 h-9 rounded-full flex items-center justify-center shadow"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                    <button type="button" onClick={onNext} aria-label="Seguinte" className="p-1.5">
                      <SkipForward className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                  <span className="text-[10px] font-mono-tabular opacity-70">
                    {formatDuration(track ? duration : 28)}
                  </span>
                </div>
              </div>
            </div>

            {/* Android Material You Widget */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--aura-text-muted)]">
                  Widget Android (Material)
                </span>
                <span className="text-[11px] text-[var(--aura-text-muted)]">AppWidget</span>
              </div>

              <div
                style={{
                  backgroundColor: coverTheme.bgElevated,
                  color: coverTheme.text,
                  borderColor: coverTheme.border,
                }}
                className="rounded-[34px] border p-4 shadow-xl flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-16 h-16 rounded-full overflow-hidden shrink-0 border shadow"
                    style={{
                      borderColor: coverTheme.border,
                      animation: 'aura-spin 12s linear infinite',
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    }}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={title}
                        className="w-full h-full object-cover scale-[1.05] block rounded-full"
                      />
                    ) : (
                      <div
                        style={{backgroundColor: coverTheme.surface}}
                        className="w-full h-full grid place-items-center"
                      >
                        <Music4 className="w-6 h-6 opacity-70" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{title}</p>
                    <p className="text-xs opacity-75 truncate">{artist}</p>
                    <p className="text-[11px] opacity-60 truncate mt-0.5">{album}</p>
                  </div>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                    style={{backgroundColor: coverTheme.accent, color: coverTheme.accentFg}}
                    className="w-12 h-12 rounded-[18px] flex items-center justify-center shrink-0 shadow-md"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>

                {/* Material Pill Control Bar */}
                <div
                  style={{backgroundColor: coverTheme.surface}}
                  className="rounded-full px-3 py-1.5 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={onPrev}
                    aria-label="Anterior"
                    className="p-1.5 rounded-full hover:bg-white/10"
                  >
                    <SkipBack className="w-4 h-4 fill-current" />
                  </button>

                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{backgroundColor: coverTheme.rangeTrack}}>
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{width: `${progressPct}%`, backgroundColor: coverTheme.accent}}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={onNext}
                    aria-label="Seguinte"
                    className="p-1.5 rounded-full hover:bg-white/10"
                  >
                    <SkipForward className="w-4 h-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={t(lang, 'favorites')}
                    className={`p-1.5 rounded-full ${isFavorite ? 'text-red-500' : 'opacity-75'}`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
