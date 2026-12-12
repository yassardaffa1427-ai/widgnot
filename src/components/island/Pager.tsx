import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PAGE_ORDER, useUI } from '@/store/ui';
import { useSettings } from '@/store/settings';
import { ArrowCircle } from '../ui/Icons';
import { PAGE_ICONS, PAGE_LABELS, PagerSettingsIcon } from '../ui/PagerIcons';
import { contentSpring, instant } from '@/lib/motion';

/**
 * Panah + indikator halaman (Figma 270:2811).
 * Default: page dots (dot aktif memanjang jadi pil).
 * Hover di area indikator: berubah mulus menjadi deretan ikon widget + ikon Settings.
 */
export function Pager() {
  const { page, go, goTo } = useUI();
  const hiddenPages = useSettings((s) => s.hiddenPages);
  const openSettings = useSettings((s) => s.openSettings);
  const theme = useSettings((s) => s.theme);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();
  const tr = reduced ? instant : contentSpring;

  const visiblePages = PAGE_ORDER.filter((p) => !hiddenPages.includes(p));
  const activeDotColor = theme === 'light' ? '#262626' : '#ffffff';
  const inactiveDotColor = theme === 'light' ? 'rgba(38, 38, 38, 0.24)' : 'rgba(255, 255, 255, 0.28)';

  return (
    <div
      className="pager"
      style={page === 'music' ? { borderTop: '0.5px solid rgba(255, 255, 255, 0.06)' } : undefined}
    >
      <button className="icon-btn" onClick={() => go(-1)} aria-label="Halaman sebelumnya">
        <ArrowCircle dir="left" />
      </button>

      <div
        className="pager__center"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHovered(false);
          }
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {hovered ? (
            <motion.div
              key="icons"
              className="pager__icons"
              role="tablist"
              aria-label="Navigasi widget"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, filter: 'blur(3px)' }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.88, filter: 'blur(3px)' }}
              transition={tr}
            >
              {visiblePages.map((p) => {
                const Icon = PAGE_ICONS[p];
                const active = p === page;
                return (
                  <motion.button
                    key={p}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={PAGE_LABELS[p]}
                    title={PAGE_LABELS[p]}
                    className={`pager__icon ${active ? 'pager__icon--active' : ''}`}
                    onClick={() => goTo(p)}
                    whileHover={reduced ? undefined : { scale: 1.14 }}
                    whileTap={reduced ? undefined : { scale: 0.92 }}
                    transition={tr}
                  >
                    <Icon size={22} />
                  </motion.button>
                );
              })}

              {/* Ikon Settings terakhir -> membuka Settings Modal */}
              <motion.button
                type="button"
                aria-label="Settings"
                title="Settings"
                className="pager__icon pager__icon--settings"
                onClick={() => openSettings()}
                whileHover={reduced ? undefined : { scale: 1.14 }}
                whileTap={reduced ? undefined : { scale: 0.92 }}
                transition={tr}
              >
                <PagerSettingsIcon size={22} />
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="dots"
              className="pager__dots"
              role="tablist"
              aria-label="Widget"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, filter: 'blur(2px)' }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, filter: 'blur(2px)' }}
              transition={tr}
            >
              {visiblePages.map((p) => (
                <motion.button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={p === page}
                  aria-label={PAGE_LABELS[p]}
                  className="pager__dot"
                  onClick={() => goTo(p)}
                  animate={{
                    width: p === page ? 38 : 5,
                    backgroundColor: p === page ? activeDotColor : inactiveDotColor,
                  }}
                  transition={tr}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button className="icon-btn" onClick={() => go(1)} aria-label="Halaman berikutnya">
        <ArrowCircle />
      </button>
    </div>
  );
}
