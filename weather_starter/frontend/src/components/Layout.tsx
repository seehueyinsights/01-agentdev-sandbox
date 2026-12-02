import { Sidebar } from './Sidebar';
import { Hero } from './Hero';
import { useTheme } from '../theme';

export function Layout() {
  const { theme } = useTheme();

  return (
    <div data-theme={theme} className="app-shell relative flex h-full min-h-screen w-full">
      <Sidebar />
      <Hero />
    </div>
  );
}
