import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { ActiveView } from '@/src/types/study';

interface HeaderProps {
  activeView: ActiveView;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onAddSubject: () => void;
}

const VIEW_TITLES: Record<ActiveView, string> = {
  overview: 'Dashboard',
  subjects: 'Subjects',
  timetable: 'Daily Timetable',
  checklist: 'Study Checklist',
  progress: 'Progress Tracker',
};

export function Header({
  activeView,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onAddSubject,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-[56px] lg:h-[60px] items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-[#F8F8FC]/90 dark:bg-[#0B0F19]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
            Cadence
          </span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-[17px] font-semibold text-slate-900 dark:text-white truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131929] text-slate-600 hover:text-violet-600 hover:border-violet-200 dark:text-slate-300 dark:hover:text-violet-400 dark:hover:border-violet-800 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>

        <button
          type="button"
          onClick={onAddSubject}
          className="flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 text-sm font-medium text-white hover:from-violet-700 hover:to-blue-700 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Add Subject</span>
          <span className="sm:hidden">Subject</span>
        </button>
      </div>
    </header>
  );
}
