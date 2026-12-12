import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSettings } from '@/store/settings';

export type PageId = 'music' | 'bluetooth' | 'ai' | 'note' | 'calendar' | 'timer' | 'todo' | 'drop';
/** Urutan halaman = urutan page-dot di Figma (8 halaman dengan AI) */
export const PAGE_ORDER: PageId[] = ['music', 'bluetooth', 'ai', 'note', 'calendar', 'timer', 'todo', 'drop'];

interface UIState {
  open: boolean;
  page: PageId;
  dir: 1 | -1;
  /** true saat editor catatan dimaksimalkan (584px) */
  wide: boolean;
  /** true saat form add activities terbuka (node 26:3408, h: 785px) */
  addingAct: boolean;
  /** true saat timer diminimalkan (293x145, node 11:1132 / 11:1238) */
  timerMinimized: boolean;
  /** true saat widget drop diminimalkan (tinggi 245px) */
  dropCompact: boolean;
  /** true saat speech bubble deadline alert sedang terlihat di layar */
  bubbleVisible: boolean;
  setOpen: (open: boolean) => void;
  go: (d: 1 | -1) => void;
  goTo: (p: PageId) => void;
  setWide: (w: boolean) => void;
  setAddingAct: (v: boolean) => void;
  setTimerMinimized: (v: boolean) => void;
  setDropCompact: (v: boolean) => void;
  setBubbleVisible: (v: boolean) => void;
}

export const useUI = create<UIState>()(
  persist(
    (set, get) => ({
      open: false,
      page: 'music',
      dir: 1,
      wide: false,
      addingAct: false,
      timerMinimized: false,
      dropCompact: false,
      bubbleVisible: false,
      setOpen: (open) =>
        set({
          open,
          wide: open ? get().wide : false,
          addingAct: open ? get().addingAct : false,
          timerMinimized: open ? get().timerMinimized : false,
        }),
      go: (d) => {
        const hidden = useSettings.getState().hiddenPages;
        const visible = PAGE_ORDER.filter((p) => !hidden.includes(p));
        const list = visible.length > 0 ? visible : PAGE_ORDER;
        const cur = list.indexOf(get().page);
        const idx = cur === -1 ? 0 : cur;
        const next = list[(idx + d + list.length) % list.length];
        set({ page: next, dir: d, wide: false, addingAct: false, timerMinimized: false });
      },
      goTo: (p) => {
        const cur = PAGE_ORDER.indexOf(get().page);
        const nx = PAGE_ORDER.indexOf(p);
        set({ page: p, dir: nx >= cur ? 1 : -1, wide: false, addingAct: false, timerMinimized: false });
      },
      setWide: (wide) => set({ wide }),
      setAddingAct: (addingAct) => set({ addingAct }),
      setTimerMinimized: (timerMinimized) => set({ timerMinimized }),
      setDropCompact: (dropCompact) => set({ dropCompact }),
      setBubbleVisible: (bubbleVisible) => set({ bubbleVisible }),
    }),
    {
      name: 'widgnot-ui',
      partialize: (state) => ({ page: state.page }),
      merge: (persisted, current) => {
        const p = persisted as Partial<UIState> | undefined;
        const validPage = p?.page && PAGE_ORDER.includes(p.page) ? p.page : current.page;
        return { ...current, page: validPage };
      },
    }
  )
);
