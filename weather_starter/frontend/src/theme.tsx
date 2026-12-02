import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export const themes = [
  { id: 'apple', label: 'Apple', description: 'The original glassy blue design' },
  { id: 'tropical', label: 'Tropical Glass', description: 'Teal, aqua, and coral' },
  { id: 'monsoon', label: 'Monsoon Radar', description: 'Dark navy with electric accents' },
  { id: 'rainy-window', label: 'Rainy Window', description: 'Blue-gray with warm window light' },
  {
    id: 'morning-newspaper',
    label: 'Morning Newspaper',
    description: 'Editorial ivory and charcoal',
  },
  { id: 'solar-atlas', label: 'Solar Atlas', description: 'Satellite blue with solar accents' },
  { id: 'soft-forecast', label: 'Soft Forecast', description: 'Pastel blue, lavender, and peach' },
  {
    id: 'weather-station',
    label: 'Weather Station',
    description: 'Moss green with instrument details',
  },
  { id: 'coastal-resort', label: 'Coastal Resort', description: 'Sand, seafoam, and terracotta' },
  {
    id: 'neon-night-radar',
    label: 'Neon Night Radar',
    description: 'Electric blue and magenta night mode',
  },
  { id: 'botanical-rain', label: 'Botanical Rain', description: 'Forest green with misty accents' },
  {
    id: 'minimal-instrument',
    label: 'Minimal Instrument',
    description: 'Quiet charcoal with one blue accent',
  },
  { id: 'civic-data', label: 'Civic Data', description: 'Legible civic blue with alert red' },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'weather-starter-theme';

function isThemeId(value: string | null): value is ThemeId {
  return themes.some((theme) => theme.id === value);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isThemeId(saved) ? saved : 'apple';
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
