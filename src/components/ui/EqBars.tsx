import { motion } from 'motion/react';
import { useSettings } from '@/store/settings';

/** Tiga bar equalizer (ikon "music on" di Figma). Beranimasi saat `active`. */
export function EqBars({ active, size = 29, bordered = false, color }: { active: boolean; size?: number; bordered?: boolean; color?: string }) {
  const isLight = useSettings((s) => s.theme === 'light');
  const barBg = color ?? (isLight ? '#007aff' : '#fff');
  const bars = [{ h: 8, d: 0 }, { h: 13, d: 0.15 }, { h: 7, d: 0.3 }];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4, width: size, height: size }} aria-hidden>
      {bars.map((b, i) => (
        <motion.i
          key={i}
          style={{
            width: 5,
            borderRadius: 20,
            background: barBg,
            display: 'block',
            height: b.h,
            opacity: active ? 1 : 0.55,
            border: bordered ? '1px solid #1b1b1b' : 'none',
            boxSizing: 'border-box',
          }}
          animate={active ? { height: [b.h, b.h + 6, b.h - 3, b.h + 4, b.h] } : { height: b.h }}
          transition={active ? { duration: 1.1, repeat: Infinity, delay: b.d, ease: 'easeInOut' } : { duration: 0.2 }}
        />
      ))}
    </span>
  );
}
