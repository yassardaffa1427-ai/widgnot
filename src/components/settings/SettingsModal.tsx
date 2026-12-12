import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  useSettings,
  type SettingsSection,
  type WidgnotScale,
} from '@/store/settings';
import { PAGE_ORDER } from '@/store/ui';
import { useMusic } from '@/store/music';
import { useAI } from '@/store/ai';
import { useData } from '@/store/data';
import { useDrop } from '@/store/drop';
import { PAGE_LABELS } from '@/components/ui/PagerIcons';
import { AIMascotAvatar } from '@/components/ui/AIMascotAvatar';
import { BreakTeaCup, FocusGlove, Trash } from '@/components/ui/Icons';
import { contentSpring, instant } from '@/lib/motion';
import '@/styles/settings.css';

interface NavMeta {
  id: SettingsSection;
  label: string;
  tileBg: string;
  keywords: string;
  glyph: JSX.Element;
}

const NAV_ITEMS: NavMeta[] = [
  {
    id: 'general',
    label: 'General',
    tileBg: '#606063',
    keywords: 'size bluetooth startup windows about',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="3.5" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
    ),
  },
  {
    id: 'pages',
    label: 'Pages',
    tileBg: '#6455EB',
    keywords: 'notch order hide show widgets',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </svg>
    ),
  },
  {
    id: 'appearance',
    label: 'Appearance',
    tileBg: '#BF50E9',
    keywords: 'theme dark light classic glass blur border',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'music',
    label: 'Music Player',
    tileBg: '#FF2D55',
    keywords: 'spotify youtube lyrics thumbnail color brightness',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M9 18V6l11-2v12" />
        <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
        <circle cx="17.5" cy="16" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'timer',
    label: 'Timer',
    tileBg: '#FF9F0A',
    keywords: 'pomodoro focus preset duration countdown',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2M9 2h6" />
      </svg>
    ),
  },
  {
    id: 'ai',
    label: 'AI Chat Assistant',
    tileBg: 'linear-gradient(153deg, #2FDEFF 0%, #FFC97D 100%)',
    keywords: 'gemini api key model chat meeting',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
      </svg>
    ),
  },
  {
    id: 'calendar',
    label: 'Calendar',
    tileBg: '#FF453A',
    keywords: 'activities schedule clear events',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" />
      </svg>
    ),
  },
  {
    id: 'shelf',
    label: 'Shelf',
    tileBg: '#28CD50',
    keywords: 'drop drag paste clipboard files clear',
    glyph: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M12 3l9 5-9 5-9-5 9-5Z" />
        <path d="M3 13l9 5 9-5M3 18l9 5 9-5" />
      </svg>
    ),
  },
];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`settings-toggle ${checked ? 'settings-toggle--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <motion.span layout transition={contentSpring} className="settings-toggle__thumb" />
    </button>
  );
}

const SCALES: WidgnotScale[] = ['auto', 100, 115, 130, 150];

export function SettingsModal() {
  const s = useSettings();
  const music = useMusic();
  const ai = useAI();
  const data = useData();
  const drop = useDrop();
  const reduced = useReducedMotion();
  const tr = reduced ? instant : contentSpring;

  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<SettingsSection[]>([s.activeSection]);
  const [histIdx, setHistIdx] = useState(0);
  const [apiKeyDraft, setApiKeyDraft] = useState(ai.apiKey);
  const [keySaved, setKeySaved] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetMin, setNewPresetMin] = useState('15');
  const [newPresetMode, setNewPresetMode] = useState<'focus' | 'break'>('break');

  useEffect(() => {
    setApiKeyDraft(ai.apiKey);
  }, [ai.apiKey]);

  useEffect(() => {
    if (!s.settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') s.closeSettings();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s.settingsOpen, s.closeSettings]);

  const navigate = (next: SettingsSection) => {
    if (next === s.activeSection) return;
    const sliced = history.slice(0, histIdx + 1);
    setHistory([...sliced, next]);
    setHistIdx(sliced.length);
    s.setActiveSection(next);
  };

  const goBack = () => {
    if (histIdx <= 0) return;
    const nextIdx = histIdx - 1;
    setHistIdx(nextIdx);
    s.setActiveSection(history[nextIdx]);
  };

  const goForward = () => {
    if (histIdx >= history.length - 1) return;
    const nextIdx = histIdx + 1;
    setHistIdx(nextIdx);
    s.setActiveSection(history[nextIdx]);
  };

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.includes(q),
    );
  }, [query]);

  const activeTitle =
    s.activeSection === 'about'
      ? 'About'
      : s.activeSection === 'shelf'
        ? 'Shelf — Drag Once, Paste Later'
        : NAV_ITEMS.find((n) => n.id === s.activeSection)?.label ?? 'Settings';

  const visiblePages = PAGE_ORDER.filter((p) => !s.hiddenPages.includes(p));
  const hiddenPages = PAGE_ORDER.filter((p) => s.hiddenPages.includes(p));

  return (
    <AnimatePresence>
      {s.settingsOpen && (
        <motion.div
          className="settings-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={reduced ? instant : { duration: 0.16 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) s.closeSettings();
          }}
        >
          <motion.div
            className="settings-win"
            role="dialog"
            aria-modal="true"
            aria-label="Widgnot Settings"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
            transition={tr}
          >
            {/* ── Left Sidebar ── */}
            <aside className="settings-side">
              <div className="settings-lights">
                <button
                  type="button"
                  className="settings-light settings-light--close"
                  onClick={s.closeSettings}
                  aria-label="Tutup pengaturan"
                  title="Tutup"
                />
                <button
                  type="button"
                  className="settings-light settings-light--min"
                  onClick={s.closeSettings}
                  aria-label="Sembunyikan pengaturan"
                />
                <span className="settings-light settings-light--max" aria-hidden="true" />
              </div>

              <div className="settings-search">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                </svg>
                <input
                  type="text"
                  placeholder="Search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Cari pengaturan"
                />
              </div>

              <nav className="settings-nav" aria-label="Kategori pengaturan">
                {filteredNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`settings-nav__item ${s.activeSection === item.id ? 'settings-nav__item--active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <span className="settings-nav__tile" style={{ background: item.tileBg }}>
                      {item.glyph}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>

              <div className="settings-side__spacer" />
              <div className="settings-side__divider" />

              <button
                type="button"
                className={`settings-nav__item ${s.activeSection === 'about' ? 'settings-nav__item--active' : ''}`}
                onClick={() => navigate('about')}
              >
                <span className="settings-nav__tile" style={{ background: '#606063' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
                  </svg>
                </span>
                <span>About</span>
              </button>
            </aside>

            {/* ── Right Content Panel ── */}
            <main className="settings-panel">
              <div className="settings-header">
                <div className="settings-history">
                  <button
                    type="button"
                    className="settings-history__btn"
                    onClick={goBack}
                    disabled={histIdx <= 0}
                    aria-label="Kembali"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <span className="settings-history__sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="settings-history__btn"
                    onClick={goForward}
                    disabled={histIdx >= history.length - 1}
                    aria-label="Maju"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
                <h2 className="settings-title">{activeTitle}</h2>
              </div>

              <div className="settings-body">
                {s.activeSection === 'appearance' && (
                  <>
                    <p className="settings-desc">Choose how the Widgnot notch renders over your desktop.</p>

                    <div className="settings-appear-grid">
                      {/* Classic Option */}
                      <button
                        type="button"
                        className="settings-appear-card settings-appear-card--selected"
                        onClick={() => undefined}
                      >
                        <div className="settings-appear-preview settings-appear-preview--classic">
                          <div className="settings-appear-notch">
                            <span className="settings-appear-thumb settings-appear-thumb--classic" />
                            <span className="settings-appear-lines">
                              <span className="settings-appear-line1" />
                              <span className="settings-appear-line2" />
                            </span>
                          </div>
                        </div>
                        <div className="settings-appear-footer">
                          <div className="settings-row__copy">
                            <span className="settings-row__title">Classic</span>
                            <span className="settings-row__sub">
                              {s.theme === 'light' ? 'Solid matte light surface' : 'Solid matte dark surface'}
                            </span>
                          </div>
                          <span className="settings-radio settings-radio--checked" aria-hidden="true">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                        </div>
                      </button>

                      {/* Glass Effect Option — Soon Update */}
                      <button
                        type="button"
                        disabled
                        className="settings-appear-card settings-appear-card--disabled"
                        title="Glass Effect akan hadir di update berikutnya"
                      >
                        <div className="settings-appear-preview settings-appear-preview--glass">
                          <span className="settings-soon-badge">Soon Update</span>
                          <div className="settings-appear-notch settings-appear-notch--glass">
                            <span className="settings-appear-thumb settings-appear-thumb--glass" />
                            <span className="settings-appear-lines">
                              <span className="settings-appear-line1" />
                              <span className="settings-appear-line2" />
                            </span>
                          </div>
                        </div>
                        <div className="settings-appear-footer">
                          <div className="settings-row__copy">
                            <span className="settings-row__title">Glass Effect (Soon Update)</span>
                            <span className="settings-row__sub">Translucent frosted blur</span>
                          </div>
                          <span className="settings-radio" aria-hidden="true" />
                        </div>
                      </button>
                    </div>

                    {/* Classic Settings Card */}
                    <div className="settings-card settings-card--pad">
                      <span className="settings-row__title">Classic Settings</span>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span className="settings-row__sub" style={{ fontWeight: 500 }}>Theme</span>
                        <div className="settings-seg" role="tablist" aria-label="Theme mode">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={s.theme === 'dark'}
                            className={`settings-seg__btn ${s.theme === 'dark' ? 'settings-seg__btn--active' : ''}`}
                            onClick={() => s.setTheme('dark')}
                          >
                            Dark
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={s.theme === 'light'}
                            className={`settings-seg__btn ${s.theme === 'light' ? 'settings-seg__btn--active' : ''}`}
                            onClick={() => s.setTheme('light')}
                          >
                            Light
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Subtle Notch Border Card */}
                    <div className="settings-card">
                      <div className="settings-row">
                        <div className="settings-row__copy">
                          <span className="settings-row__title">Subtle Notch Border</span>
                          <span className="settings-row__sub">
                            Add a 1px highlight edge around the expanded notch
                          </span>
                        </div>
                        <Switch
                          checked={s.subtleBorder}
                          onChange={s.setSubtleBorder}
                          label="Subtle Notch Border"
                        />
                      </div>
                    </div>
                  </>
                )}

                {s.activeSection === 'general' && (
                  <>
                    <div className="settings-card settings-card--pad">
                      <div className="settings-row__copy">
                        <span className="settings-row__title">Widgnot Size</span>
                        <span className="settings-row__sub">Scale the notch widget dimensions on your display</span>
                      </div>
                      <div className="settings-seg">
                        {SCALES.map((sc) => (
                          <button
                            key={String(sc)}
                            type="button"
                            className={`settings-seg__btn ${s.widgnotScale === sc ? 'settings-seg__btn--active' : ''}`}
                            onClick={() => s.setWidgnotScale(sc)}
                          >
                            {sc === 'auto' ? 'Auto' : `${sc}%`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="settings-card">
                      <div className="settings-row">
                        <div className="settings-row__left">
                          <span className="settings-row__icon" style={{ background: '#0A84FF' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M7 7l10 10-5 4V3l5 4L7 17" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          <div className="settings-row__copy">
                            <span className="settings-row__title">Bluetooth Connection</span>
                            <span className="settings-row__sub">
                              {music.btEnabled
                                ? music.btConnected
                                  ? `${music.btName} connected`
                                  : 'Bluetooth On'
                                : 'Bluetooth Off'}
                            </span>
                          </div>
                        </div>
                        <Switch
                          checked={music.btEnabled}
                          onChange={() => void music.toggleBluetooth()}
                          label="Bluetooth Connection"
                        />
                      </div>

                      <div className="settings-row">
                        <div className="settings-row__left">
                          <span className="settings-row__icon" style={{ background: '#28CD50' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <path d="M12 2v10M18.4 6.6a9 9 0 1 1-12.8 0" strokeLinecap="round" />
                            </svg>
                          </span>
                          <div className="settings-row__copy">
                            <span className="settings-row__title">Start with Windows</span>
                            <span className="settings-row__sub">Launch Widgnot automatically when you turn on your laptop</span>
                          </div>
                        </div>
                        <Switch
                          checked={s.startWithWindows}
                          onChange={s.setStartWithWindows}
                          label="Start with Windows"
                        />
                      </div>

                      <button
                        type="button"
                        className="settings-row settings-row--clickable"
                        onClick={() => navigate('about')}
                      >
                        <div className="settings-row__left">
                          <span className="settings-row__icon" style={{ background: '#606063' }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
                            </svg>
                          </span>
                          <div className="settings-row__copy">
                            <span className="settings-row__title">About Widgnot</span>
                            <span className="settings-row__sub">Version 2.5.0 · Up to date</span>
                          </div>
                        </div>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </>
                )}

                {s.activeSection === 'pages' && (
                  <>
                    <p className="settings-desc">Your notch shows these pages in order.</p>

                    <span className="settings-section-label">In your notch</span>
                    <div className="settings-card">
                      {visiblePages.map((p, idx) => (
                        <div key={p} className="settings-row" style={{ padding: '10px 14px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, fontWeight: 500 }}>
                            <span style={{ color: 'var(--settings-muted)', width: 14 }}>{idx + 1}</span>
                            <span>{PAGE_LABELS[p]}</span>
                          </span>
                          <Switch
                            checked
                            onChange={() => s.togglePageVisibility(p)}
                            label={`Tampilkan ${PAGE_LABELS[p]}`}
                          />
                        </div>
                      ))}
                    </div>

                    {hiddenPages.length > 0 && (
                      <>
                        <span className="settings-section-label">Hidden</span>
                        <div className="settings-card">
                          {hiddenPages.map((p) => (
                            <div key={p} className="settings-row" style={{ padding: '10px 14px' }}>
                              <span style={{ fontSize: 12.5, color: 'var(--settings-muted)' }}>{PAGE_LABELS[p]}</span>
                              <Switch
                                checked={false}
                                onChange={() => s.togglePageVisibility(p)}
                                label={`Tampilkan ${PAGE_LABELS[p]}`}
                              />
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}

                {s.activeSection === 'music' && (
                  <>
                    <div
                      className="settings-card"
                      style={{
                        padding: 14,
                        background: s.syncMusicColor
                          ? 'linear-gradient(135deg, #2563eb 0%, #38bdf8 100%)'
                          : 'var(--settings-card)',
                        color: s.syncMusicColor ? '#ffffff' : 'var(--settings-text)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div className="settings-row__copy">
                          <span style={{ fontSize: 13, fontWeight: 700 }}>
                            {music.hasActiveMedia ? music.tracks[music.index]?.name : 'Pop, pop フラッシュを浴びて'}
                          </span>
                          <span style={{ fontSize: 11, opacity: 0.85 }}>
                            Ambient color synced from album thumbnail
                          </span>
                        </div>
                        <span style={{ fontSize: 11, fontVariantNumeric: 'tabular-nums', opacity: 0.9 }}>01:45</span>
                      </div>
                    </div>

                    <div className="settings-card">
                      <div className="settings-row">
                        <div className="settings-row__left">
                          <span className="settings-row__icon" style={{ background: '#FF2D55' }}>♫</span>
                          <div className="settings-row__copy">
                            <span className="settings-row__title">Sync Color with Music Thumbnail</span>
                            <span className="settings-row__sub">Automatically tint notch background from active album art</span>
                          </div>
                        </div>
                        <Switch
                          checked={s.syncMusicColor}
                          onChange={s.setSyncMusicColor}
                          label="Sync Color with Music Thumbnail"
                        />
                      </div>

                      <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                        <div className="settings-slider-head">
                          <span>Thumbnail Color Brightness</span>
                          <span className="settings-slider-val">{s.musicBrightness}%</span>
                        </div>
                        <input
                          type="range"
                          className="settings-slider"
                          min={20}
                          max={120}
                          value={s.musicBrightness}
                          disabled={!s.syncMusicColor}
                          style={{ ['--p' as string]: `${((s.musicBrightness - 20) / 100) * 100}%` }}
                          onChange={(e) => s.setMusicBrightness(Number(e.target.value))}
                          aria-label="Thumbnail Color Brightness"
                        />
                        <div className="settings-slider-labels">
                          <span>Dim (20%)</span>
                          <span>Balanced</span>
                          <span>Vibrant (120%)</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {s.activeSection === 'timer' && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <p className="settings-desc">Set custom timer durations for your activities</p>
                      <button
                        type="button"
                        className="settings-btn"
                        onClick={() => {
                          const el = document.getElementById('timer-quick-add-input');
                          el?.focus();
                        }}
                      >
                        + Add Activity
                      </button>
                    </div>

                    <div className="settings-card">
                      {s.timerPresets.map((preset) => {
                        const presetMode = preset.mode ?? 'focus';
                        return (
                          <div key={preset.id} className="settings-row" style={{ padding: '10px 14px' }}>
                            <div className="settings-row__left">
                              <span
                                style={{
                                  width: 24,
                                  height: 24,
                                  display: 'grid',
                                  placeItems: 'center',
                                  color: s.theme === 'light' ? '#1a1a1a' : '#ffffff',
                                  flex: 'none',
                                }}
                              >
                                {presetMode === 'focus' ? <FocusGlove size={24} /> : <BreakTeaCup size={24} />}
                              </span>
                              <div className="settings-row__copy">
                                <span className="settings-row__title">{preset.name}</span>
                                <span className="settings-row__sub">
                                  {presetMode === 'focus' ? 'Focus time' : 'Break time'}
                                </span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="settings-stepper">
                                <button type="button" onClick={() => s.updatePresetMinutes(preset.id, -1)} aria-label="Kurangi 1 menit">−</button>
                                <span>{preset.minutes} min</span>
                                <button type="button" onClick={() => s.updatePresetMinutes(preset.id, 1)} aria-label="Tambah 1 menit">+</button>
                              </div>
                              <button
                                type="button"
                                onClick={() => s.removePreset(preset.id)}
                                aria-label={`Hapus ${preset.name}`}
                                style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, padding: 0 }}
                              >
                                <Trash size={24} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      className="settings-card settings-card--pad"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newPresetName.trim()) return;
                        s.addPreset(newPresetName, Number(newPresetMin), newPresetMode);
                        setNewPresetName('');
                      }}
                    >
                      <span className="settings-row__title">Quick Add Custom Activity</span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          id="timer-quick-add-input"
                          type="text"
                          className="settings-input"
                          placeholder="e.g. Design Sprint"
                          value={newPresetName}
                          onChange={(e) => setNewPresetName(e.target.value)}
                        />
                        <input
                          type="number"
                          className="settings-input"
                          style={{ maxWidth: 74 }}
                          min={1}
                          max={180}
                          value={newPresetMin}
                          onChange={(e) => setNewPresetMin(e.target.value)}
                        />
                        <select
                          className="settings-input"
                          style={{ maxWidth: 108, cursor: 'pointer' }}
                          value={newPresetMode}
                          onChange={(e) => setNewPresetMode(e.target.value as 'focus' | 'break')}
                          aria-label="Mode timer"
                        >
                          <option value="focus">Focus time</option>
                          <option value="break">Break time</option>
                        </select>
                        <button
                          type="submit"
                          className="settings-btn"
                          style={{ background: '#28cd50', color: '#ffffff' }}
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {s.activeSection === 'ai' && (
                  <>
                    <div className="settings-card settings-card--pad">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div className="settings-row__copy">
                          <span className="settings-row__title">Google Gemini API Key</span>
                          <span className="settings-row__sub">Connect your own Gemini key for notch AI chat</span>
                        </div>
                        {ai.apiKey && <span className="settings-pill-badge settings-pill-badge--green">Connected</span>}
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="password"
                          className="settings-input"
                          placeholder="AIzaSy..."
                          value={apiKeyDraft}
                          onChange={(e) => {
                            setApiKeyDraft(e.target.value);
                            setKeySaved(false);
                          }}
                        />
                        <button
                          type="button"
                          className="settings-btn"
                          onClick={() => {
                            ai.setApiKey(apiKeyDraft);
                            setKeySaved(true);
                          }}
                        >
                          {keySaved ? 'Saved' : 'Save Key'}
                        </button>
                      </div>
                      <span className="settings-row__sub">Your API key is encrypted and stored locally on this device.</span>
                    </div>

                    <div className="settings-card">
                      <div className="settings-row">
                        <span className="settings-row__title">Default Model</span>
                        <span className="settings-row__sub" style={{ fontWeight: 600 }}>{ai.modelLabel || 'Gemini 2.5 Flash'}</span>
                      </div>
                      <div className="settings-row">
                        <div className="settings-row__copy">
                          <span className="settings-row__title">Show AI Chat</span>
                          <span className="settings-row__sub">Quick-ask assistant directly from the expanded notch</span>
                        </div>
                        <Switch
                          checked={!s.hiddenPages.includes('ai')}
                          onChange={() => s.togglePageVisibility('ai')}
                          label="Show AI Chat"
                        />
                      </div>
                    </div>
                  </>
                )}

                {s.activeSection === 'calendar' && (
                  <div className="settings-card">
                    <div className="settings-row">
                      <div className="settings-row__left">
                        <span className="settings-row__icon" style={{ background: '#FF453A' }}>📅</span>
                        <div className="settings-row__copy">
                          <span className="settings-row__title">Show Today&apos;s Activities</span>
                          <span className="settings-row__sub">
                            {data.activities.length} scheduled activities currently saved in calendar
                          </span>
                        </div>
                      </div>
                      <Switch
                        checked={s.showTodayActivities}
                        onChange={s.setShowTodayActivities}
                        label="Show Today's Activities"
                      />
                    </div>
                    <div className="settings-row">
                      <div className="settings-row__copy">
                        <span className="settings-row__title">Clear All Activities</span>
                        <span className="settings-row__sub">Remove all scheduled events and reminders from your notch calendar</span>
                      </div>
                      <button
                        type="button"
                        className="settings-btn settings-btn--danger"
                        onClick={() => data.clearActivities()}
                      >
                        Clear All Activities
                      </button>
                    </div>
                  </div>
                )}

                {s.activeSection === 'shelf' && (
                  <div className="settings-card">
                    <div className="settings-row">
                      <div className="settings-row__copy">
                        <span className="settings-row__title">Drag Once, Paste Later</span>
                        <span className="settings-row__sub">Drop files or text into the notch to keep them ready to paste</span>
                      </div>
                      <Switch checked={s.shelfEnabled} onChange={s.setShelfEnabled} label="Drag Once, Paste Later" />
                    </div>
                    <div className="settings-row">
                      <div className="settings-row__copy">
                        <span className="settings-row__title">Remove Item After Paste</span>
                        <span className="settings-row__sub">{drop.items.length} items currently stored</span>
                      </div>
                      <Switch
                        checked={s.removeAfterPaste}
                        onChange={s.setRemoveAfterPaste}
                        label="Remove Item After Paste"
                      />
                    </div>
                    <div className="settings-row">
                      <div className="settings-row__copy">
                        <span className="settings-row__title">Clear All Items</span>
                        <span className="settings-row__sub">Remove all dragged files, snippets, and pinned items from Shelf</span>
                      </div>
                      <button
                        type="button"
                        className="settings-btn settings-btn--danger"
                        onClick={() => drop.clearAll()}
                      >
                        Clear All Items
                      </button>
                    </div>
                  </div>
                )}

                {s.activeSection === 'about' && (
                  <>
                    <div className="settings-about-hero">
                      <div className="settings-about-logo">
                        <AIMascotAvatar size={56} />
                      </div>
                      <span style={{ fontSize: 18, fontWeight: 700 }}>Widgnot</span>
                      <span className="settings-row__sub">Version 2.5.0</span>
                      <span className="settings-row__sub">A living notch for Windows</span>
                    </div>

                    <span className="settings-section-label">Info</span>
                    <div className="settings-card">
                      <div className="settings-row">
                        <span className="settings-row__title">What&apos;s new in 2.5</span>
                        <span className="settings-pill-badge">New</span>
                      </div>
                      <div className="settings-row">
                        <span className="settings-row__title">Website</span>
                        <span className="settings-row__sub">widgnot.app</span>
                      </div>
                      <div className="settings-row">
                        <span className="settings-row__title">Made by</span>
                        <span className="settings-row__sub">Yassar Daffa</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </main>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
