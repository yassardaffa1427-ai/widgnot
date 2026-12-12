import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { timerTotal, useTimer } from '@/store/timer';
import { useSettings } from '@/store/settings';
import { fmtMMSS } from '@/lib/date';
import { Ring } from '../ui/Ring';
import { AddSquare, BreakTeaCup, Chevron, FocusGlove, MinusSquare, Pause, Play, Restart, Stopwatch } from '../ui/Icons';
import { contentSpring, instant } from '@/lib/motion';

export const TIMER_COLOR = { focus: '#ff453a', break: '#64d2ff' } as const;

export function TimerWidget() {
  const t = useTimer();
  const isLight = useSettings((s) => s.theme === 'light');
  const presets = useSettings((s) => s.timerPresets);
  const openSettings = useSettings((s) => s.openSettings);
  const setDropdownOpen = useSettings((s) => s.setDropdownOpen);
  const reduced = useReducedMotion();

  const [menuOpen, setMenuOpen] = useState(false);

  // Inform Tauri hit-testing while dropdown portal is open
  useEffect(() => {
    setDropdownOpen(menuOpen);
    return () => setDropdownOpen(false);
  }, [menuOpen, setDropdownOpen]);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activePreset = presets.find((p) => p.id === t.activePresetId) ?? presets[0];
  const color = TIMER_COLOR[t.mode];
  const progress = t.remaining / Math.max(1, timerTotal(t));

  // Position dropdown portal cleanly under trigger button & close on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const updatePos = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) {
        setMenuPos({ top: rect.bottom + 6, left: rect.left });
      }
    };
    updatePos();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', updatePos);
    };
  }, [menuOpen]);

  const playBg =
    t.mode === 'focus'
      ? '#ff3b30'
      : isLight
        ? '#007aff'
        : '#64d2ff';
  const playFg = t.mode === 'focus' || isLight ? '#ffffff' : '#06232b';

  const ringInnerBg = isLight
    ? t.mode === 'focus'
      ? 'rgba(255, 69, 58, 0.24)'
      : 'rgba(100, 210, 255, 0.28)'
    : 'transparent';

  return (
    <section className="widget" style={{ overflow: 'visible' }}>
      <div className="timer">
        <span
          style={{
            position: 'relative',
            width: 84,
            height: 84,
            display: 'grid',
            placeItems: 'center',
            flex: 'none',
            borderRadius: '50%',
            background: ringInnerBg,
            filter: `drop-shadow(0 0 10px ${color}66)`,
          }}
        >
          <Ring size={84} stroke={10} progress={progress} color={color} track={`${color}33`} />
          <span style={{ position: 'absolute', color: isLight ? '#000000' : '#ffffff' }}>
            <Stopwatch size={44} />
          </span>
        </span>

        <div className="timer__body">
          <div>
            <div className="timer__label" style={isLight ? { textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 } : undefined}>
              {t.mode === 'focus' ? 'fokus time' : 'break time'}
            </div>
            <div className="timer__line">
              <div className="timer__time">
                <button className="icon-btn" onClick={() => t.adjust(-1)} disabled={t.running} aria-label="Kurangi 5 menit">
                  <MinusSquare />
                </button>
                <span>{fmtMMSS(t.remaining)}</span>
                <button className="icon-btn" onClick={() => t.adjust(1)} disabled={t.running} aria-label="Tambah 5 menit">
                  <AddSquare />
                </button>
              </div>
              <button className="icon-btn" onClick={t.reset} aria-label="Reset">
                <Restart />
              </button>
            </div>
          </div>

          {/* Bottom row: Play/Pause pill + Preset Dropdown (Figma 281:9696 / 281:9855 / 281:9760) */}
          <div className="timer__actions">
            <button
              type="button"
              className="timer__play-pill"
              onClick={t.toggle}
              aria-label={t.running ? 'Jeda' : 'Mulai'}
              style={{ background: playBg, color: playFg }}
            >
              {t.running ? <Pause size={15} /> : <Play size={15} />}
            </button>

            <div className="timer-dd">
              <button
                ref={triggerRef}
                type="button"
                className="timer-dd__trigger"
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
              >
                <span className="timer-dd__label">{activePreset?.name ?? 'Deep Work'}</span>
                <Chevron size={14} dir={menuOpen ? 'up' : 'down'} />
              </button>

              {typeof document !== 'undefined' &&
                createPortal(
                  <AnimatePresence>
                    {menuOpen && menuPos && (
                      <motion.div
                        ref={menuRef}
                        className="timer-dd__menu"
                        role="listbox"
                        aria-label="Pilih preset timer"
                        style={{ top: menuPos.top, left: menuPos.left, marginTop: 0 }}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
                        transition={reduced ? instant : contentSpring}
                      >
                        {presets.map((preset) => {
                          const isSelected = preset.id === activePreset?.id;
                          const presetMode = preset.mode ?? 'focus';
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              className={`timer-dd__item ${isSelected ? 'timer-dd__item--active' : ''}`}
                              onClick={() => {
                                t.applyPreset({
                                  id: preset.id,
                                  minutes: preset.minutes,
                                  mode: presetMode,
                                });
                                setMenuOpen(false);
                              }}
                            >
                              <span
                                style={{
                                  display: 'grid',
                                  placeItems: 'center',
                                  width: 18,
                                  height: 18,
                                  color: isLight ? '#1a1a1a' : '#ffffff',
                                  flex: 'none',
                                }}
                              >
                                {presetMode === 'focus' ? <FocusGlove size={18} /> : <BreakTeaCup size={18} />}
                              </span>
                              <span className="timer-dd__name">{preset.name}</span>
                              <span className="timer-dd__meta">{preset.minutes}m</span>
                            </button>
                          );
                        })}
                        <div className="timer-dd__sep" />
                        <button
                          type="button"
                          className="timer-dd__manage"
                          onClick={() => {
                            setMenuOpen(false);
                            openSettings('timer');
                          }}
                        >
                          Atur preset di Settings…
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>,
                  document.body,
                )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
