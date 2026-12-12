import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PAGE_ORDER, type PageId } from '@/store/ui';

export type SettingsSection =
  | 'general'
  | 'pages'
  | 'appearance'
  | 'music'
  | 'timer'
  | 'ai'
  | 'calendar'
  | 'shelf'
  | 'about';

export type ThemeMode = 'dark' | 'light';
export type WidgnotScale = 'auto' | 100 | 115 | 130 | 150;

export interface TimerPreset {
  id: string;
  name: string;
  mode: 'focus' | 'break';
  minutes: number;
  color: string;
}

const DEFAULT_PRESETS: TimerPreset[] = [
  { id: 'deep-work', name: 'Deep Work', mode: 'focus', minutes: 25, color: '#FF9F0A' },
  { id: 'short-break', name: 'Short Break', mode: 'break', minutes: 5, color: '#30D158' },
  { id: 'reading', name: 'Reading Session', mode: 'break', minutes: 45, color: '#7C69FF' },
  { id: 'workout', name: 'Workout', mode: 'focus', minutes: 30, color: '#FF375F' },
];

interface SettingsState {
  settingsOpen: boolean;
  dropdownOpen: boolean;
  activeSection: SettingsSection;
  theme: ThemeMode;
  darkIntensity: number;
  subtleBorder: boolean;
  widgnotScale: WidgnotScale;
  startWithWindows: boolean;
  hiddenPages: PageId[];
  syncMusicColor: boolean;
  musicBrightness: number;
  showTodayActivities: boolean;
  shelfEnabled: boolean;
  removeAfterPaste: boolean;
  timerPresets: TimerPreset[];

  openSettings: (section?: SettingsSection) => void;
  closeSettings: () => void;
  setDropdownOpen: (open: boolean) => void;
  setActiveSection: (section: SettingsSection) => void;
  setTheme: (theme: ThemeMode) => void;
  setDarkIntensity: (v: number) => void;
  setSubtleBorder: (v: boolean) => void;
  setWidgnotScale: (scale: WidgnotScale) => void;
  setStartWithWindows: (v: boolean) => void;
  togglePageVisibility: (page: PageId) => void;
  setSyncMusicColor: (v: boolean) => void;
  setMusicBrightness: (v: number) => void;
  setShowTodayActivities: (v: boolean) => void;
  setShelfEnabled: (v: boolean) => void;
  setRemoveAfterPaste: (v: boolean) => void;
  updatePresetMinutes: (id: string, delta: number) => void;
  addPreset: (name: string, minutes: number, mode?: 'focus' | 'break') => void;
  removePreset: (id: string) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      settingsOpen: false,
      dropdownOpen: false,
      activeSection: 'appearance',
      theme: 'dark',
      darkIntensity: 16,
      subtleBorder: true,
      widgnotScale: 100,
      startWithWindows: true,
      hiddenPages: [],
      syncMusicColor: true,
      musicBrightness: 75,
      showTodayActivities: true,
      shelfEnabled: true,
      removeAfterPaste: false,
      timerPresets: DEFAULT_PRESETS,

      openSettings: (section) =>
        set((s) => ({
          settingsOpen: true,
          activeSection: section ?? s.activeSection,
        })),
      closeSettings: () => set({ settingsOpen: false }),
      setDropdownOpen: (dropdownOpen) => set({ dropdownOpen }),
      setActiveSection: (activeSection) => set({ activeSection }),
      setTheme: (theme) => set({ theme }),
      setDarkIntensity: (darkIntensity) =>
        set({ darkIntensity: Math.max(0, Math.min(100, Math.round(darkIntensity))) }),
      setSubtleBorder: (subtleBorder) => set({ subtleBorder }),
      setWidgnotScale: (widgnotScale) => set({ widgnotScale }),
      setStartWithWindows: (startWithWindows) => set({ startWithWindows }),
      togglePageVisibility: (page) =>
        set((s) => {
          const isHidden = s.hiddenPages.includes(page);
          if (isHidden) {
            return { hiddenPages: s.hiddenPages.filter((p) => p !== page) };
          }
          // Keep at least 1 page visible
          const visibleCount = PAGE_ORDER.filter((p) => !s.hiddenPages.includes(p)).length;
          if (visibleCount <= 1) return s;
          return { hiddenPages: [...s.hiddenPages, page] };
        }),
      setSyncMusicColor: (syncMusicColor) => set({ syncMusicColor }),
      setMusicBrightness: (musicBrightness) =>
        set({ musicBrightness: Math.max(20, Math.min(120, Math.round(musicBrightness))) }),
      setShowTodayActivities: (showTodayActivities) => set({ showTodayActivities }),
      setShelfEnabled: (shelfEnabled) => set({ shelfEnabled }),
      setRemoveAfterPaste: (removeAfterPaste) => set({ removeAfterPaste }),
      updatePresetMinutes: (id, delta) =>
        set((s) => ({
          timerPresets: s.timerPresets.map((p) =>
            p.id === id ? { ...p, minutes: Math.max(1, Math.min(180, p.minutes + delta)) } : p,
          ),
        })),
      addPreset: (name, minutes, mode = 'focus') =>
        set((s) => {
          const clean = name.trim();
          if (!clean) return s;
          const colors = ['#FF9F0A', '#30D158', '#7C69FF', '#FF375F', '#64D2FF'];
          const color = colors[s.timerPresets.length % colors.length];
          return {
            timerPresets: [
              ...s.timerPresets,
              {
                id: `preset-${Date.now()}`,
                name: clean,
                mode,
                minutes: Math.max(1, Math.min(180, Math.round(minutes) || 15)),
                color,
              },
            ],
          };
        }),
      removePreset: (id) =>
        set((s) => ({
          timerPresets: s.timerPresets.filter((p) => p.id !== id),
        })),
    }),
    {
      name: 'widgnot:settings:v1',
      partialize: (s) => ({
        theme: s.theme,
        darkIntensity: s.darkIntensity,
        subtleBorder: s.subtleBorder,
        widgnotScale: s.widgnotScale,
        startWithWindows: s.startWithWindows,
        hiddenPages: s.hiddenPages,
        syncMusicColor: s.syncMusicColor,
        musicBrightness: s.musicBrightness,
        showTodayActivities: s.showTodayActivities,
        shelfEnabled: s.shelfEnabled,
        removeAfterPaste: s.removeAfterPaste,
        timerPresets: s.timerPresets,
      }),
    },
  ),
);
