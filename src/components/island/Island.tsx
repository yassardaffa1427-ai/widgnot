import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion,
} from 'motion/react';
import { useUI, type PageId } from '@/store/ui';
import { useData } from '@/store/data';
import { useTimer } from '@/store/timer';
import { useMeeting } from '@/store/meeting';
import { useMusic } from '@/store/music';
import { useSettings } from '@/store/settings';
import { useViewport } from '@/lib/hooks';
import { contentSpring, instant, islandSpring, snapSpring } from '@/lib/motion';
import { Navbar } from './Navbar';
import { Pager } from './Pager';
import { IdlePill } from './IdlePill';
import { TimerMinimize } from './TimerMinimize';
import { MusicWidget } from '../widgets/MusicWidget';
import { BluetoothWidget } from '../widgets/BluetoothWidget';
import { AIWidget } from '../widgets/AIWidget';
import { NoteWidget } from '../widgets/NoteWidget';
import { CalendarWidget } from '../widgets/CalendarWidget';
import { TimerWidget } from '../widgets/TimerWidget';
import { TodoWidget } from '../widgets/TodoWidget';
import { DropWidget } from '../widgets/DropWidget';

const WIDGETS: Record<PageId, () => JSX.Element> = {
  music: MusicWidget,
  bluetooth: BluetoothWidget,
  ai: AIWidget,
  note: NoteWidget,
  calendar: CalendarWidget,
  timer: TimerWidget,
  todo: TodoWidget,
  drop: DropWidget,
};

const IDLE = 84;         // ukuran pill
const W = 416;           // lebar panel
const W_WIDE = 584;      // lebar editor catatan maksimal
const W_TIMER_MIN = 293; // lebar minimize timer (node 11:1132)
const H_TIMER_MIN = 145; // tinggi minimize timer (node 11:1132)
const MARGIN = 16;       // jarak ke tepi layar
const HIDE_OFFSET = 42;  // sembunyi setengahnya (42px terlihat, 42px di luar layar)

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

const pageV = {
  enter: (d: number) => ({ x: d * 36, opacity: 0, filter: 'blur(8px)', scale: 0.97 }),
  center: { x: 0, opacity: 1, filter: 'blur(0px)', scale: 1 },
  exit: (d: number) => ({ x: -d * 36, opacity: 0, filter: 'blur(8px)', scale: 0.97 }),
};

export const FIGMA_HEIGHTS: Record<PageId, number> = {
  music: 338,
  bluetooth: 236,
  ai: 425,
  note: 405,
  calendar: 650,
  timer: 246,
  todo: 385,
  drop: 450,
};

export function Island() {
  const { open, page, dir, wide, addingAct, timerMinimized, dropCompact, bubbleVisible, setOpen, goTo } = useUI();
  const { hasActiveMedia, playing: isMusicPlaying, gradient: musicGradient } = useMusic();
  const autoHide = useData((s) => s.autoHide);
  const settingsOpen = useSettings((s) => s.settingsOpen);
  const dropdownOpen = useSettings((s) => s.dropdownOpen);
  const syncMusicColor = useSettings((s) => s.syncMusicColor);
  const musicBrightness = useSettings((s) => s.musicBrightness);
  const reduce = useReducedMotion();
  const vp = useViewport();
  const controls = useDragControls();

  const x = useMotionValue(0);
  const y = useMotionValue(70);
  const [hover, setHover] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [isIdleHidden, setIsIdleHidden] = useState(false);
  const [idleDock, setIdleDock] = useState<'left' | 'right'>('right');

  const dragged = useRef(false);
  const startPos = useRef<{ x: number; y: number } | null>(null);

  const isTimerMin = open && timerMinimized && page === 'timer';
  const isDropCompact = open && page === 'drop' && dropCompact;

const W_AI_WIDE = Math.round(416 * 1.35); // lebar maximize AI (+35% = 562px)
const H_AI_WIDE = Math.round(410 * 1.45); // tinggi maximize AI (+45% = 595px)

  const targetW = open
    ? (isTimerMin ? W_TIMER_MIN : (page === 'note' && wide ? W_WIDE : page === 'ai' && wide ? W_AI_WIDE : W))
    : IDLE;
  const targetH = open
    ? (isTimerMin
        ? H_TIMER_MIN
        : isDropCompact
        ? 245
        : page === 'note' && wide
        ? 436
        : page === 'ai' && wide
        ? H_AI_WIDE
        : page === 'todo' && addingAct
        ? 785
        : FIGMA_HEIGHTS[page])
    : IDLE;
  const w = targetW;
  const h = Math.min(targetH, vp.h - MARGIN * 2);
  const spring = reduce ? instant : islandSpring;

  // Posisi awal: tepi kanan layar
  useLayoutEffect(() => {
    x.set(Math.max(MARGIN, window.innerWidth - IDLE - MARGIN));
  }, [x]);

  // Hitung mundur 10 detik saat idle tanpa hover/drag untuk auto-hide ke pinggir layar
  useEffect(() => {
    if (open || !autoHide || dragging || hover) {
      if (open || !autoHide || dragging) {
        setIsIdleHidden(false);
      }
      return;
    }

    const timer = setTimeout(() => {
      const curX = x.get();
      const side = curX < vp.w / 2 ? 'left' : 'right';
      setIdleDock(side);
      setIsIdleHidden(true);
    }, 10000); // 10 detik

    return () => clearTimeout(timer);
  }, [open, autoHide, dragging, hover, vp.w, x]);

  // Jaga posisi saat ukuran berubah atau auto-hide / peek
  useEffect(() => {
    const maxX = vp.w - w - MARGIN;
    const maxY = vp.h - h - MARGIN;
    let tx: number;

    if (!open && autoHide && isIdleHidden) {
      // Sembunyi setengahnya (42px mengintip di pinggir layar)
      tx = idleDock === 'left' ? -HIDE_OFFSET : vp.w - HIDE_OFFSET;
    } else if (!open && autoHide && !isIdleHidden && (x.get() < MARGIN || x.get() > maxX)) {
      // Keluar (peek) kembali ke margin tepi layar
      tx = idleDock === 'left' ? MARGIN : maxX;
    } else {
      tx = clamp(x.get(), MARGIN, maxX);
    }

    const ty = clamp(y.get(), MARGIN, maxY);
    const a = animate(x, tx, spring);
    const b = animate(y, ty, spring);
    return () => { a.stop(); b.stop(); };
  }, [w, h, open, autoHide, isIdleHidden, idleDock, vp.w, vp.h, spring, x, y]);

  // Sync bounding box ke desktop overlay Tauri/Electron untuk hit-testing presisi
  useEffect(() => {
    const reportBounds = () => {
      if (settingsOpen || dropdownOpen) {
        window.electronAPI?.updateWidgetBounds?.({
          x: 0,
          y: 0,
          w: vp.w,
          h: vp.h,
          open: true,
          dragging: true,
          has_bubble: false,
          is_left_dock: false,
        });
        window.electronAPI?.setInteractive?.(true);
        return;
      }
      window.electronAPI?.updateWidgetBounds?.({
        x: x.get(),
        y: y.get(),
        w,
        h,
        open,
        dragging,
        has_bubble: bubbleVisible,
        is_left_dock: idleDock === 'left' || x.get() < vp.w / 2,
      });
    };
    reportBounds();
    const unsubX = x.on('change', reportBounds);
    const unsubY = y.on('change', reportBounds);
    return () => {
      unsubX();
      unsubY();
    };
  }, [w, h, open, dragging, bubbleVisible, idleDock, vp.w, vp.h, x, y, settingsOpen, dropdownOpen]);

  // Esc = tutup, Alt+W = shortcut cadangan
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open && !useSettings.getState().settingsOpen) setOpen(false);
      if (e.altKey && e.key.toLowerCase() === 'w') {
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, setOpen]);

  const openWidget = () => {
    window.electronAPI?.setInteractive(true);
    setIsIdleHidden(false);
    if (useMeeting.getState().isRecording) {
      goTo('ai');
      setOpen(true);
      return;
    }
    const t = useTimer.getState();
    const isTimerActive = t.running || t.remaining < (t.mode === 'focus' ? t.focusSec : t.breakSec);
    if (isTimerActive) {
      goTo('timer');
    }
    setOpen(true);
  };

  const onDragEnd = () => {
    setDragging(false);
    const maxX = vp.w - w - MARGIN;
    const maxY = vp.h - h - MARGIN;
    const s = reduce ? instant : snapSpring;
    const finalX = clamp(x.get(), MARGIN, maxX);
    animate(x, finalX, s);
    animate(y, clamp(y.get(), MARGIN, maxY), s);
    setIdleDock(finalX < vp.w / 2 ? 'left' : 'right');
    if (!hover && !settingsOpen && !dropdownOpen) {
      window.electronAPI?.setInteractive(false);
    }
  };

  const origin = (idleDock === 'left' || x.get() < vp.w / 2) ? 'top left' : 'top right';
  const Widget = WIDGETS[page];

  return (
    <div className="stage">
      <motion.div
        className="dock"
        style={{ x, y }}
        drag dragControls={controls} dragListener={false} dragMomentum={false}
        onDrag={(_, info) => {
          if (Math.hypot(info.offset.x, info.offset.y) > 4) {
            dragged.current = true;
            if (!dragging) setDragging(true);
          }
        }}
        onDragStart={() => {
          dragged.current = true;
          setDragging(true);
          setIsIdleHidden(false);
        }}
        onDragEnd={onDragEnd}
        onPointerEnter={() => {
          setHover(true);
          setIsIdleHidden(false);
          window.electronAPI?.setInteractive(true);
        }}
        onPointerLeave={() => {
          setHover(false);
          // Saat mouse meninggalkan panel island, bebaskan klik ke monitor/aplikasi lain di belakangnya
          // Jangan pernah matikan interactivity saat Settings modal atau Dropdown terbuka!
          if (!dragging && !settingsOpen && !dropdownOpen) {
            window.electronAPI?.setInteractive(false);
          }
        }}
      >
        {/* Sensor area tambahan agar mouse mendekati pinggir layar langsung auto-peek */}
        {!open && isIdleHidden && (
          <div
            style={{
              position: 'absolute',
              top: -8,
              bottom: -8,
              ...(idleDock === 'right'
                ? { left: -28, width: 28 }
                : { right: -28, width: 28 }),
              pointerEvents: 'auto',
            }}
          />
        )}

        <motion.div className="island" initial={false} animate={{ width: w, height: h }} transition={spring}>
          <AnimatePresence initial={false} mode="popLayout">
            {open ? (
              <motion.div
                key={isTimerMin ? 'timer-min' : 'panel'}
                className="panel"
                style={{ width: '100%', height: '100%', transformOrigin: origin }}
                initial={{ opacity: 0, scale: 0.9, filter: 'blur(12px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'none', transition: { ...contentSpring, delay: reduce ? 0 : 0.07 } }}
                exit={{ opacity: 0, scale: 0.9, filter: 'blur(12px)', transition: { duration: 0.14 } }}
              >
                {isTimerMin ? (
                  <TimerMinimize controls={controls} onDragBegin={() => { dragged.current = false; }} />
                ) : (
                  <>
                    {/* Background Bottom Dynamic Music Glow Gradient (Figma 5:2927) */}
                    <AnimatePresence>
                      {page === 'music' && hasActiveMedia && syncMusicColor && (
                        <motion.div
                          key="music-glow-gradient"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: (isMusicPlaying ? 1 : 0.6) * Math.min(1, musicBrightness / 100) }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.5, ease: 'easeInOut' }}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background: musicGradient,
                            pointerEvents: 'none',
                            zIndex: 0,
                            borderRadius: 'inherit',
                          }}
                        />
                      )}
                    </AnimatePresence>
                    <Navbar controls={controls} onDragBegin={() => { dragged.current = false; }} />
                    <div className="body" style={{ position: 'relative', zIndex: 1 }}>
                      <div className="body__scroll" style={page === 'ai' ? { display: 'flex', flexDirection: 'column', height: '100%' } : undefined}>
                        <AnimatePresence initial={false} mode="wait" custom={dir}>
                          <motion.div
                            key={page} custom={dir} variants={pageV} initial="enter" animate="center" exit="exit"
                            transition={contentSpring}
                            style={page === 'ai' ? { flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100%' } : undefined}
                          >
                            <Widget />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                    <div style={{ position: 'relative', zIndex: 1, flex: 'none' }}>
                      <Pager />
                    </div>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.button
                key="pill" className="pill" aria-label="Buka Widgnot"
                initial={{ opacity: 0, scale: 0.6, filter: 'blur(8px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'none', transition: { ...contentSpring, delay: reduce ? 0 : 0.05 } }}
                exit={{ opacity: 0, scale: 0.6, filter: 'blur(8px)', transition: { duration: 0.12 } }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!open) {
                    goTo('drop');
                    setOpen(true);
                  }
                }}
                onPointerDown={(e) => {
                  startPos.current = { x: e.clientX, y: e.clientY };
                  dragged.current = false;
                  controls.start(e);
                }}
                onPointerUp={(e) => {
                  const dx = startPos.current ? Math.abs(e.clientX - startPos.current.x) : 0;
                  const dy = startPos.current ? Math.abs(e.clientY - startPos.current.y) : 0;
                  if (!dragged.current || (dx < 6 && dy < 6)) {
                    openWidget();
                  }
                }}
                onClick={(e) => {
                  e.preventDefault();
                  if (!dragged.current) {
                    openWidget();
                  }
                }}
              >
                <IdlePill isLeftDock={idleDock === 'left' || x.get() < vp.w / 2} />
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}
