import { themes, useTheme } from '../theme';

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const selected = themes.find((option) => option.id === theme) ?? themes[0];

  return (
    <label className="theme-selector absolute right-4 top-4 z-40 flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium shadow-lg backdrop-blur-xl focus-within:ring-2 focus-within:ring-white/60">
      <span className="sr-only">Visual theme</span>
      <span aria-hidden="true" className="theme-selector-dot h-2 w-2 rounded-full" />
      <span className="hidden sm:inline">Theme</span>
      <span aria-hidden="true" className="pr-1">
        {selected.label}
      </span>
      <select
        aria-label="Visual theme"
        value={theme}
        onChange={(event) => setTheme(event.target.value as typeof theme)}
        className="theme-selector-select absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 outline-none"
        title={selected.description}
      >
        {themes.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
